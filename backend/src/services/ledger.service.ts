
import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import prisma from "../config/database";
import {
  generateGenesisDigest,
  generateEntryDigest
} from "../utils/digest";

export type LedgerEntryType = "TOPUP" | "SPEND" | "REFUND";

interface CreateLedgerEntryInput {
  businessId: string;
  type: LedgerEntryType;
  amount: number;
  day: string;
  createdAt: Date;
  memo?: string;
  refundOfId?: string;
}

export async function createLedgerEntry(
  tx: Prisma.TransactionClient,
  input: CreateLedgerEntryInput
) {
  const {
    businessId,
    type,
    amount,
    day,
    createdAt,
    memo,
    refundOfId
  } = input;

  // Validate transaction amount.
  if (
    !Number.isSafeInteger(amount) ||
    amount < 1 ||
    amount > 10_000_000
  ) {
    throw new Error("Invalid transaction amount.");
  }

  // Lock the business row to prevent concurrent ledger writes.
  const lockedBusiness = await tx.$queryRaw<Array<{ id: string }>>`
    SELECT "id"
    FROM "Business"
    WHERE "id" = CAST(${businessId} AS uuid)
    FOR UPDATE
  `;

  if (lockedBusiness.length === 0) {
    throw new Error("Business not found.");
  }

  // Find the most recent entry for this business and day.
  const previousEntry = await tx.ledgerEntry.findFirst({
    where: {
      businessId,
      day
    },
    orderBy: {
      seq: "desc"
    }
  });

  // Assign the next sequence number.
  const seq = previousEntry ? previousEntry.seq + 1 : 1;

  // Determine the previous digest.
  const previousDigest = previousEntry
    ? previousEntry.digest
    : generateGenesisDigest(businessId, day);

  // Generate a unique ID before calculating the digest.
  const id = randomUUID();

  // Always use the exact UTC ISO timestamp.
  const timestamp = createdAt.toISOString();

  // Generate the current entry digest.
  const digest = generateEntryDigest(
    previousDigest,
    id,
    type,
    amount,
    timestamp,
    businessId
  );

  // Save the entry in PostgreSQL.
  const entry = await tx.ledgerEntry.create({
    data: {
      id,
      businessId,
      type,
      amount,
      memo: memo ?? null,
      refundOfId: refundOfId ?? null,
      createdAt,
      day,
      seq,
      previousDigest,
      digest
    }
  });

  // Update the daily ledger checkpoint.
  await tx.ledgerDayHead.upsert({
    where: {
      businessId_day: {
        businessId,
        day
      }
    },
    create: {
      businessId,
      day,
      entryCount: seq,
      lastDigest: digest
    },
    update: {
      entryCount: seq,
      lastDigest: digest
    }
  });

  return entry;

  return entry;
}
