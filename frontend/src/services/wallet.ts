
import api from "./api";

export interface LedgerEntry {
  id: string;
  type: "TOPUP" | "SPEND" | "REFUND";
  amount: number;
  memo: string | null;
  refundOf: string | null;
  createdAt: string;
  day: string;
  seq: number;
  previousDigest: string;
  digest: string;
}

export interface LedgerResponse {
  day: string;
  entries: LedgerEntry[];
}

export interface WalletResponse {
  balance: number;
  totalTopups: number;
  totalSpends: number;
  totalRefunds: number;
}

export interface VerificationResponse {
  day: string;
  ok: boolean;
  count: number;
  lastDigest: string;
  firstBadEntryId: string | null;
}

export async function getWallet(): Promise<WalletResponse> {
  const response = await api.get("/wallet");
  return response.data;
}

export async function getLedger(day: string): Promise<LedgerResponse> {
  const response = await api.get("/ledger", {
    params: { day }
  });
  return response.data;
}

export async function verifyLedger(
  day: string
): Promise<VerificationResponse> {
  const response = await api.get("/ledger/verify", {
    params: { day }
  });
  return response.data;
}

export function getTodayIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

export function formatPaise(amount: number): string {
  return (amount / 100).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  });
}

export async function createTopup(amount: number) {
  const response = await api.post(
    "/topups",
    { amount },
    {
      headers: {
        "Idempotency-Key": crypto.randomUUID()
      }
    }
  );

  return response.data;
}

export async function createSpend(amount: number, memo?: string) {
  const response = await api.post(
    "/spends",
    { amount, memo },
    {
      headers: {
        "Idempotency-Key": crypto.randomUUID()
      }
    }
  );

  return response.data;
}

export async function createRefund(
  spendId: string,
  amount: number
) {
  const response = await api.post(
    `/spends/${spendId}/refunds`,
    { amount },
    {
      headers: {
        "Idempotency-Key": crypto.randomUUID()
      }
    }
  );

  return response.data;
}