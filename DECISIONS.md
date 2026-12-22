# Technical Decisions – Team Wallet

## 1. Multi-Tenant Architecture

**Decision:** Use a business-based multi-tenant architecture.

Each business receives a unique ID during registration. Users, wallet transactions, ledger entries, idempotency records, and daily checkpoints are associated with that business.

**Reason:** This ensures that businesses operate independently and cannot access another business's financial data.

All resource queries are scoped using the authenticated user's business ID. If a resource belongs to another business, the API returns `404 NOT_FOUND`.

## 2. Monetary Representation

**Decision:** Store all monetary values as integer paise.

**Reason:** Floating-point arithmetic can introduce precision errors in financial calculations.

For example:
- ₹1 = 100 paise.
- ₹100 = 10,000 paise.

This allows accurate addition, subtraction, and comparison of wallet transactions.

## 3. Ledger-Based Wallet Balance

**Decision:** Do not maintain a separate wallet balance column.

Calculate the balance directly from ledger entries:

`Balance = TOPUP + REFUND - SPEND`

**Reason:** The ledger remains the single source of truth. This avoids inconsistencies between a stored balance and the actual transaction history.

## 4. Append-Only Ledger

**Decision:** Ledger entries are never updated or deleted.

New financial operations create new entries with one of these types:

- `TOPUP`
- `SPEND`
- `REFUND`

**Reason:** Maintaining an immutable transaction history improves auditability and makes financial changes traceable.

Refunds are represented as new entries linked to their original spend.

## 5. SHA-256 Hash Chaining

**Decision:** Use SHA-256 to create a tamper-evident daily hash chain for each business.

Each entry's digest depends on:
- Previous digest
- Entry ID
- Transaction type
- Amount
- UTC timestamp
- Business ID

The first entry uses a deterministic genesis digest.

**Reason:** Modifying an entry changes its calculated digest and breaks the subsequent chain.

Daily chains also make verification manageable by separating entries by business and date.

## 6. Daily Checkpoints

**Decision:** Maintain a `LedgerDayHead` record for each business and day.

It stores:
- Total entry count
- Latest entry digest

**Reason:** The checkpoint allows verification to detect missing entries and discrepancies between the stored ledger and the expected chain state.

Checkpoint updates occur in the same database transaction as ledger entry creation.

## 7. Idempotency

**Decision:** Require an `Idempotency-Key` for every write operation.

Store the key, business ID, endpoint, request hash, and original response.

**Reason:** Network retries or repeated submissions should not create duplicate financial transactions.

If the same key is reused with a different request, the API returns `422 IDEMPOTENCY_MISMATCH`.

## 8. Concurrent Transaction Safety

**Decision:** Use PostgreSQL database transactions and row-level locking on the business record.

**Reason:** Two simultaneous spending requests must not independently calculate the same available balance and cause an overdraft.

Serializing financial writes for a business ensures that each operation sees the latest committed ledger state.

## 9. Refund Validation

**Decision:** Refunds are allowed only against existing spend entries.

The cumulative refund amount cannot exceed the original spend amount.

**Reason:** This prevents invalid refunds and ensures that refund history remains linked to the transaction being reversed.

## 10. Authentication and Validation

**Decision:** Use JWT for authentication, bcryptjs for password hashing, and Zod for request validation.

**Reason:** These provide authenticated API access, safer password storage, and validation of incoming request data.

## 11. Technology Choices

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Static type checking |
| Vite | Frontend development and build |
| Tailwind CSS | Responsive styling |
| Express | Backend API |
| PostgreSQL | Relational database |
| Prisma | Database access and transactions |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Zod | Request validation |

## 12. Timestamp and Business-Day Handling

**Decision:** Store transaction timestamps in UTC with millisecond precision and calculate the ledger day using the `Asia/Kolkata` timezone.

**Reason:** UTC provides consistent timestamp storage, while Indian Standard Time ensures daily ledger grouping follows the required business timezone.