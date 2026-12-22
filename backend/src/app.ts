
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes";
import { errorHandler } from "./middleware/error.middleware";
import walletRoutes from "./routes/wallet.routes";
import ledgerRoutes from "./routes/ledger.routes";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ ok: true });
});

app.use("/api", authRoutes);
app.use("/api", walletRoutes);
app.use("/api", ledgerRoutes);
app.use(errorHandler);

export default app;
