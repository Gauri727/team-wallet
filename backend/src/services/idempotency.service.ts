import { Prisma } from "@prisma/client";
import { sha256 } from "../utils/digest";

export function createRequestHash(body: unknown): string {
  return sha256(JSON.stringify(body));
}

export async function saveIdempotencyResponse(
  tx: Prisma.TransactionClient,
  businessId: string,
  key: string,
  endpoint: string,
  requestHash: string,
  status: number,
  body: Record<string, unknown>
) {
  await tx.idempotencyRecord.create({
    data: {
      businessId,
      key,
      endpoint,
      requestHash,
      responseStatus: status,
      responseBody: body as Prisma.InputJsonValue
    }
  });
}