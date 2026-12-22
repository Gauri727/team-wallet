
import { Router } from "express";
import { authenticateToken } from "../middleware/auth.middleware";
import {
  getWalletBalance,
  topUp,
  spend,
  refund
} from "../controllers/wallet.controller";

const router = Router();

router.get("/wallet", authenticateToken, getWalletBalance);

router.post("/topups", authenticateToken, topUp);

router.post("/spends", authenticateToken, spend);

router.post("/spends/:id/refunds", authenticateToken, refund);

export default router;
