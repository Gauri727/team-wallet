
import { Response } from "express";
import prisma from "../config/database";
import { AuthRequest } from "../middleware/auth.middleware";
import {
  generateGenesisDigest,
  generateEntryDigest
} from "../utils/digest";
import { getISTToday } from "../utils/date";

function validDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;

  const date = new Date(`${day}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === day
  );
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

// GET /api/ledger?day=YYYY-MM-DD
export async function getLedger(
  req: AuthRequest,
  res: Response
) {
  try {
    const businessId = req.user?.businessId;

    if (!businessId) {
      return res.status(401).json({
        code: "UNAUTHENTICATED",
        detail: "Authentication required."
      });
    }

    const requestedDay = req.query.day;

    if (
      requestedDay !== undefined &&
      (typeof requestedDay !== "string" || !validDay(requestedDay))
    ) {
      return res.status(400).json({
        code: "VALIDATION",
        detail: "Day must be a valid YYYY-MM-DD date."
      });
    }

    const day =
      typeof requestedDay === "string"
        ? requestedDay
        : getISTToday();

    const entries = await prisma.ledgerEntry.findMany({
      where: { businessId, day },
      orderBy: { seq: "asc" }
    });

    return res.status(200).json({
      day,
      entries: entries.map(formatEntry)
    });
  } catch (error) {
    console.error("Get ledger error:", error);

    return res.status(500).json({
      code: "INTERNAL_ERROR",
      detail: "Unable to retrieve ledger."
    });
  }
}

// GET /api/entries/:id
export async function getLedgerEntry(
  req: AuthRequest,
  res: Response
) {
  try {
    const businessId = req.user?.businessId;
    const id = req.params.id;

    if (!businessId) {
      return res.status(401).json({
        code: "UNAUTHENTICATED",
        detail: "Authentication required."
      });
    }

    if (typeof id !== "string") {
      return res.status(404).json({
        code: "NOT_FOUND",
        detail: "Entry not found."
      });
    }

    const entry = await prisma.ledgerEntry.findFirst({
      where: { id, businessId }
    });

    if (!entry) {
      return res.status(404).json({
        code: "NOT_FOUND",
        detail: "Entry not found."
      });
    }

    return res.status(200).json(formatEntry(entry));
  } catch (error) {
    console.error("Get ledger entry error:", error);

    return res.status(500).json({
      code: "INTERNAL_ERROR",
      detail: "Unable to retrieve entry."
    });
  }
}

// GET /api/ledger/verify?day=YYYY-MM-DD
export async function verifyLedger(
  req: AuthRequest,
  res: Response
) {
  try {
    const businessId = req.user?.businessId;

    if (!businessId) {
      return res.status(401).json({
        code: "UNAUTHENTICATED",
        detail: "Authentication required."
      });
    }

    const requestedDay = req.query.day;

    if (
      requestedDay !== undefined &&
      (typeof requestedDay !== "string" || !validDay(requestedDay))
    ) {
      return res.status(400).json({
        code: "VALIDATION",
        detail: "Day must be a valid YYYY-MM-DD date."
      });
    }

    const day =
      typeof requestedDay === "string"
        ? requestedDay
        : getISTToday();

    const entries = await prisma.ledgerEntry.findMany({
      where: { businessId, day },
      orderBy: { seq: "asc" }
    });

    const head = await prisma.ledgerDayHead.findUnique({
      where: {
        businessId_day: { businessId, day }
      }
    });

    let expectedPreviousDigest =
      generateGenesisDigest(businessId, day);

    let firstBadEntryId: string | null = null;

    for (let index = 0; index < entries.length; index++) {
      const entry = entries[index];

      const expectedSeq = index + 1;

      const expectedDigest = generateEntryDigest(
        expectedPreviousDigest,
        entry.id,
        entry.type,
        entry.amount,
        entry.createdAt.toISOString(),
        businessId
      );

      const valid =
        entry.seq === expectedSeq &&
        entry.previousDigest === expectedPreviousDigest &&
        entry.digest === expectedDigest;

      if (!valid) {
        firstBadEntryId = entry.id;
        break;
      }

      expectedPreviousDigest = entry.digest;
    }

    const chainValid = firstBadEntryId === null;

    const checkpointValid =
      entries.length === (head?.entryCount ?? 0) &&
      expectedPreviousDigest ===
      (head?.lastDigest ?? generateGenesisDigest(businessId, day));
    
    const ok = chainValid && checkpointValid;

    return res.status(200).json({
      day,
      ok,
      count: entries.length,
      lastDigest: expectedPreviousDigest,
      firstBadEntryId
    });
  } catch (error) {
    console.error("Verify ledger error:", error);

    return res.status(500).json({
      code: "INTERNAL_ERROR",
      detail: "Unable to verify ledger."
    });
  }
}
