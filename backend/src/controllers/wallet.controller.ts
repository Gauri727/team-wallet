import { Response } from "express";
import prisma from "../config/database";
import { AuthRequest } from "../middleware/auth.middleware";
import {
  topUpWallet,
  spendFromWallet,
  refundSpend
} from "../services/wallet.service";

function getWriteInput(req: AuthRequest) {
  return {
    businessId: req.user!.businessId,
    key: req.headers["idempotency-key"] as string,
    endpoint: req.originalUrl.split("?")[0],
    body: req.body,
    clock: req.headers["x-clock"] as string | undefined
  };
}

// GET WALLET BALANCE

export async function getWalletBalance(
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

    const totals = await prisma.ledgerEntry.groupBy({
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

    return res.status(200).json({
      balance: topups + refunds - spends,
      totalTopups: topups,
      totalSpends: spends,
      totalRefunds: refunds
    });

  } catch (error) {
    console.error("Wallet balance error:", error);

    return res.status(500).json({
      code: "INTERNAL_ERROR",
      detail: "Unable to retrieve wallet balance."
    });
  }
}

// TOP-UP

export async function topUp(
  req: AuthRequest,
  res: Response
) {
  try {
    if (!req.user?.businessId) {
      return res.status(401).json({
        code: "UNAUTHENTICATED",
        detail: "Authentication required."
      });
    }

    const result = await topUpWallet(getWriteInput(req));

    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Top-up error:", error);

    return res.status(500).json({
      code: "INTERNAL_ERROR",
      detail: "Unable to process top-up."
    });
  }
}

// SPEND

export async function spend(
  req: AuthRequest,
  res: Response
) {
  try {
    if (!req.user?.businessId) {
      return res.status(401).json({
        code: "UNAUTHENTICATED",
        detail: "Authentication required."
      });
    }

    const result = await spendFromWallet(getWriteInput(req));

    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Spend error:", error);

    return res.status(500).json({
      code: "INTERNAL_ERROR",
      detail: "Unable to process spend."
    });
  }
}

// REFUND

export async function refund(
  req: AuthRequest,
  res: Response
) {
  try {
    if (!req.user?.businessId) {
      return res.status(401).json({
        code: "UNAUTHENTICATED",
        detail: "Authentication required."
      });
    }

    const spendId = Array.isArray(req.params.id)
     ? req.params.id[0]
     : req.params.id;

    if (!spendId) {
      return res.status(404).json({
        code: "NOT_FOUND",
        detail: "Spend entry not found."
      });
    }

    const result = await refundSpend(
      getWriteInput(req),
      spendId
    );

    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Refund error:", error);

    return res.status(500).json({
      code: "INTERNAL_ERROR",
      detail: "Unable to process refund."
    });
  }
}