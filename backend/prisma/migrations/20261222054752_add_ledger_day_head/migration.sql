-- CreateTable
CREATE TABLE "LedgerDayHead" (
    "businessId" UUID NOT NULL,
    "day" VARCHAR(10) NOT NULL,
    "entryCount" INTEGER NOT NULL DEFAULT 0,
    "lastDigest" VARCHAR(64) NOT NULL,

    CONSTRAINT "LedgerDayHead_pkey" PRIMARY KEY ("businessId","day")
);

-- AddForeignKey
ALTER TABLE "LedgerDayHead" ADD CONSTRAINT "LedgerDayHead_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
