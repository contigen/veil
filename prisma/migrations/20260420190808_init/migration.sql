-- CreateEnum
CREATE TYPE "Visibility" AS ENUM ('PUBLIC', 'RECEIVER_ONLY', 'OBFUSCATED');

-- CreateEnum
CREATE TYPE "LinkStatus" AS ENUM ('ACTIVE', 'REDEEMED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "IntentStatus" AS ENUM ('DRAFT', 'GENERATED', 'CONFIRMED', 'CANCELLED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "walletAddress" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentIntent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "input" TEXT NOT NULL,
    "parsedAmount" DOUBLE PRECISION,
    "visibility" "Visibility",
    "useStealth" BOOLEAN DEFAULT true,
    "oneTime" BOOLEAN DEFAULT true,
    "note" TEXT,
    "confidence" DOUBLE PRECISION,
    "reasoning" TEXT,
    "status" "IntentStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentIntent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PayLink" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "recipientAddress" TEXT NOT NULL,
    "visibility" "Visibility" NOT NULL,
    "useStealth" BOOLEAN NOT NULL DEFAULT true,
    "oneTime" BOOLEAN NOT NULL DEFAULT true,
    "encryptedAmount" TEXT NOT NULL,
    "nullifierHash" TEXT NOT NULL,
    "recipientPubKey" TEXT NOT NULL,
    "noteEncrypted" TEXT,
    "amountRange" TEXT,
    "contextLabel" TEXT,
    "status" "LinkStatus" NOT NULL DEFAULT 'ACTIVE',
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "linkId" TEXT NOT NULL,
    "senderAddress" TEXT NOT NULL,
    "txHash" TEXT NOT NULL,
    "stealthAddress" TEXT NOT NULL,
    "ephemeralPubKey" TEXT NOT NULL,
    "amount" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_walletAddress_key" ON "User"("walletAddress");

-- CreateIndex
CREATE INDEX "User_walletAddress_idx" ON "User"("walletAddress");

-- CreateIndex
CREATE INDEX "PaymentIntent_userId_idx" ON "PaymentIntent"("userId");

-- CreateIndex
CREATE INDEX "PaymentIntent_status_idx" ON "PaymentIntent"("status");

-- CreateIndex
CREATE UNIQUE INDEX "PayLink_slug_key" ON "PayLink"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "PayLink_nullifierHash_key" ON "PayLink"("nullifierHash");

-- CreateIndex
CREATE INDEX "PayLink_creatorId_idx" ON "PayLink"("creatorId");

-- CreateIndex
CREATE INDEX "PayLink_status_idx" ON "PayLink"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_txHash_key" ON "Payment"("txHash");

-- CreateIndex
CREATE INDEX "Payment_linkId_idx" ON "Payment"("linkId");

-- CreateIndex
CREATE INDEX "Payment_senderAddress_idx" ON "Payment"("senderAddress");

-- CreateIndex
CREATE INDEX "Payment_stealthAddress_idx" ON "Payment"("stealthAddress");

-- AddForeignKey
ALTER TABLE "PaymentIntent" ADD CONSTRAINT "PaymentIntent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayLink" ADD CONSTRAINT "PayLink_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "PayLink"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
