
import crypto from "crypto";

export function sha256(value: string): string {
  return crypto
    .createHash("sha256")
    .update(value, "utf8")
    .digest("hex");
}

// Generate the starting digest for a business on a particular day
export function generateGenesisDigest(
  businessId: string,
  day: string
): string {
  const input = `genesis\n${businessId}\n${day}`;
  return sha256(input);
}

// Generate the digest for an individual ledger entry
export function generateEntryDigest(
  previousDigest: string,
  id: string,
  type: string,
  amount: number,
  createdAt: string,
  businessId: string
): string {
  const input = [
    previousDigest,
    id,
    type,
    amount,
    createdAt,
    businessId
  ].join("\n");

  return sha256(input);
}
