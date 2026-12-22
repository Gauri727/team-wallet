# Team Wallet

A multi-tenant prepaid wallet application with a secure, append-only, tamper-evident transaction ledger.

## Features

- Business registration and user authentication.
- JWT-based authentication.
- Multi-tenant data isolation.
- Wallet balance calculated entirely from ledger entries.
- Wallet top-ups, spending, and refunds.
- Integer-based monetary storage in paise.
- Append-only transaction ledger.
- SHA-256 hash chaining for tamper detection.
- Daily ledger verification.
- Idempotency protection for write operations.
- Concurrent spending protection using PostgreSQL transactions and row locking.
- Responsive React frontend.

## Tech Stack

**Frontend**
- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- Axios
- React Router

**Backend**
- Node.js
- Express 5
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT
- Zod
- bcryptjs

## Project Structure

```text
team-wallet/
├── backend/
│   ├── prisma/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   ├── package.json
│   └── index.html
├── .gitignore
├── README.md
└── DECISIONS.md
```

## Prerequisites

- Node.js
- npm
- PostgreSQL

## Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/team_wallet"
JWT_SECRET="your_secure_random_secret"
PORT=5000
NODE_ENV=development
```

Generate the Prisma client and apply database migrations:

```bash
npx prisma generate
npx prisma migrate dev
```

Start the backend:

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

## Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite.

Ensure the frontend API base URL points to the running backend.

## Production Builds

Backend:

```bash
cd backend
npm run build
npm start
```

Frontend:

```bash
cd frontend
npm run build
npm run preview
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/api/signup` | Register business and user |
| POST | `/api/login` | Authenticate user |
| GET | `/api/wallet` | Retrieve wallet balance |
| POST | `/api/topups` | Add funds |
| POST | `/api/spends` | Spend funds |
| POST | `/api/spends/:id/refunds` | Refund a spend |
| GET | `/api/ledger` | Retrieve daily ledger |
| GET | `/api/entries/:id` | Retrieve ledger entry |
| GET | `/api/ledger/verify` | Verify ledger integrity |

All write requests require an `Idempotency-Key` header.

Authenticated endpoints require a Bearer JWT token.

## Ledger Design

Each business maintains a separate daily ledger chain.

- Every entry has a unique identifier and sequential number.
- Each entry stores the previous entry's digest.
- SHA-256 generates the digest for each entry.
- The daily chain begins with a deterministic genesis digest.
- A daily checkpoint stores the entry count and latest digest.
- Ledger verification checks entry order, previous digests, calculated digests, and checkpoint consistency.

## Monetary Representation

All monetary amounts are stored as integer paise.

For example:

- ₹1 = 100 paise
- ₹100 = 10,000 paise

Wallet balance is derived from ledger entries:

`TOPUP + REFUND - SPEND`

No separate wallet balance is stored in the database.

## Testing

Backend test command:

```bash
cd backend
npm test
```

Production build checks:

```bash
cd backend
npm run build
```

```bash
cd frontend
npm run build
```

## Security and Reliability

- Password hashing using bcryptjs.
- JWT authentication.
- Business-level tenant isolation.
- Input validation using Zod.
- Database transactions for financial operations.
- Row locking to protect concurrent wallet writes.
- Idempotency records to prevent duplicate transactions.
- Append-only ledger entries with hash-chain verification.

## Author

Developed as a full-stack wallet and ledger management application.