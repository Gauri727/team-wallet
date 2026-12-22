
import "dotenv/config";
import app from "./app";
import prisma from "./config/database";

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await prisma.$connect();

    console.log("PostgreSQL connected successfully!");

    app.listen(PORT, () => {
      console.log(`Team Wallet API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();
