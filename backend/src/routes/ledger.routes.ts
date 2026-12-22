
import { Router } from "express";
import { authenticateToken } from "../middleware/auth.middleware";
import {
  getLedger,
  getLedgerEntry,
  verifyLedger
} from "../controllers/ledger.controller";

const router = Router();

router.get(
  "/ledger/verify",
  authenticateToken,
  verifyLedger
);

router.get(
  "/ledger",
  authenticateToken,
  getLedger
);

router.get(
  "/entries/:id",
  authenticateToken,
  getLedgerEntry
);

export default router;
