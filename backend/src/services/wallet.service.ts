import { Prisma } from "@prisma/client";
import prisma from "../config/database";
import { createLedgerEntry, LedgerEntryType } from "./ledger.service";
import {
  createRequestHash,
  saveIdempotencyResponse
} from "./idempotency.service";
import { getISTDay } from "../utils/date";

interface WalletWriteInput {
  businessId: string;
  key: string;
  endpoint: string;
  body: Record<string, unknown>;
  clock?: string;
}

interface WalletResult {
  status: number;
  body: Record<string, unknown>;
}

function formatEntry(entry: {
  id: string;
  type: string;
  amount: number;
  memo: string | null;
  refundOfId: string | null;
  createdAt: Date;
  day: string;
  seq: number;
  previousDigest: string;
  digest: string;
}) {
  return {
    id: entry.id,
    type: entry.type,
    amount: entry.amount,
    memo: entry.memo,
    refundOf: entry.refundOfId,
    createdAt: entry.createdAt.toISOString(),
    day: entry.day,
    seq: entry.seq,
    previousDigest: entry.previousDigest,
    digest: entry.digest
  };
}

async function getBalance(tx: Prisma.TransactionClient, businessId: string) {
  const totals = await tx.ledgerEntry.groupBy({
    by: ["type"],
    where: { businessId },
    _sum: { amount: true }
  });

  let topups = 0;
  let spends = 0;
  let refunds = 0;

  for (const item of totals) {
    const amount = item._sum.amount ?? 0;

    if (item.type === "TOPUP") topups = amount;
    if (item.type === "SPEND") spends = amount;
    if (item.type === "REFUND") refunds = amount;
  }

  return topups + refunds - spends;
}

function validateAmount(amount: unknown): amount is number {
  return (
    typeof amount === "number" &&
    Number.isSafeInteger(amount) &&
    amount >= 1 &&
    amount <= 10_000_000
  );
}

async function executeWalletWrite(
  input: WalletWriteInput,
  operation: (
    tx: Prisma.TransactionClient,
    createdAt: Date,
    day: string
  ) => Promise<WalletResult>
): Promise<WalletResult> {
  const { businessId, key, endpoint, body, clock } = input;

  if (!key || key.length < 1 || key.length > 64) {
    return {
      status: 400,
      body: {
        code: "VALIDATION",
        detail: "A valid Idempotency-Key header is required."
      }
    };
  }

  let createdAt = new Date();

  if (clock !== undefined) {
    const parsedClock = new Date(clock);

    if (Number.isNaN(parsedClock.getTime())) {
      return {
        status: 400,
        body: {
          code: "VALIDATION",
          detail: "X-Clock must contain a valid timestamp."
        }
      };
    }

    createdAt = parsedClock;
  }

  const day = getISTDay(createdAt);
  const requestHash = createRequestHash(body);

  return prisma.$transaction(
    async (tx) => {
      // Serialize all wallet writes belonging to this business.
      await tx.$queryRaw`
        SELECT "id"
        FROM "Business"
        WHERE "id" = CAST(${businessId} AS uuid)
        FOR UPDATE
      `;

      // Check whether this idempotency key was already used.
      const existing = await tx.idempotencyRecord.findUnique({
        where: {
          businessId_key: {
            businessId,
            key
          }
        }
      });

      if (existing) {
        if (
          existing.endpoint !== endpoint ||
          existing.requestHash !== requestHash
        ) {
          return {
            status: 422,
            body: {
              code: "IDEMPOTENCY_MISMATCH",
              detail: "This Idempotency-Key was already used with a different request."
            }
          };
        }

        return {
          status: existing.responseStatus,
          body: existing.responseBody as Record<string, unknown>
        };
      }

      const result = await operation(tx, createdAt, day);

      await saveIdempotencyResponse(
        tx,
        businessId,
        key,
        endpoint,
        requestHash,
        result.status,
        result.body
      );

      return result;
    },
    {
      maxWait: 5000,
      timeout: 10000
    }
  );
}

// ---------------- TOP-UP ----------------

export async function topUpWallet(input: WalletWriteInput) {
  return executeWalletWrite(input, async (tx, createdAt, day) => {
    const amount = input.body.amount;

    if (!validateAmount(amount)) {
      return {
        status: 400,
        body: {
          code: "VALIDATION",
          detail: "Amount must be an integer between 1 and 10000000 paise."
        }
      };
    }

    const entry = await createLedgerEntry(tx, {
      businessId: input.businessId,
      type: "TOPUP",
      amount,
      day,
      createdAt
    });

    return {
      status: 201,
      body: { entry: formatEntry(entry) }
    };
  });
}

// ---------------- SPEND ----------------

export async function spendFromWallet(input: WalletWriteInput) {
  return executeWalletWrite(input, async (tx, createdAt, day) => {
    const amount = input.body.amount;
    const memo = input.body.memo;

    if (!validateAmount(amount)) {
      return {
        status: 400,
        body: {
          code: "VALIDATION",
          detail: "Amount must be an integer between 1 and 10000000 paise."
        }
      };
    }

    if (
      memo !== undefined &&
      (typeof memo !== "string" || memo.length > 140)
    ) {
      return {
        status: 400,
        body: {
          code: "VALIDATION",
          detail: "Memo must be a string of at most 140 characters."
        }
      };
    }

    const balance = await getBalance(tx, input.businessId);

    if (balance < amount) {
      return {
        status: 409,
        body: {
          code: "INSUFFICIENT_FUNDS",
          detail: "Your wallet does not have enough funds."
        }
      };
    }

    const entry = await createLedgerEntry(tx, {
      businessId: input.businessId,
      type: "SPEND",
      amount,
      memo: memo as string | undefined,
      day,
      createdAt
    });

    return {
      status: 201,
      body: { entry: formatEntry(entry) }
    };
  });
}

// ---------------- REFUND ----------------

export async function refundSpend(
  input: WalletWriteInput,
  spendId: string
) {
  return executeWalletWrite(input, async (tx, createdAt, day) => {
    const amount = input.body.amount;

    if (!validateAmount(amount)) {
      return {
        status: 400,
        body: {
          code: "VALIDATION",
          detail: "Amount must be an integer between 1 and 10000000 paise."
        }
      };
    }

    const originalSpend = await tx.ledgerEntry.findFirst({
      where: {
        id: spendId,
        businessId: input.businessId,
        type: "SPEND"
      }
    });

    if (!originalSpend) {
      return {
        status: 404,
        body: {
          code: "NOT_FOUND",
          detail: "Spend entry not found."
        }
      };
    }

    const previousRefunds = await tx.ledgerEntry.aggregate({
      where: {
        businessId: input.businessId,
        refundOfId: spendId,
        type: "REFUND"
      },
      _sum: { amount: true }
    });

    const alreadyRefunded = previousRefunds._sum.amount ?? 0;
    const remainingAmount = originalSpend.amount - alreadyRefunded;

    if (amount > remainingAmount) {
      return {
        status: 409,
        body: {
          code: "REFUND_EXCEEDS_SPEND",
          detail: "The refund amount exceeds the remaining refundable amount."
        }
      };
    }

    const entry = await createLedgerEntry(tx, {
      businessId: input.businessId,
      type: "REFUND",
      amount,
      day,
      createdAt,
      refundOfId: spendId
    });

    return {
      status: 201,
      body: { entry: formatEntry(entry) }
    };
  });
}