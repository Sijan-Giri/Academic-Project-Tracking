-- ============================================================
-- Migration: add_saas_billing_fields
-- Adds ENTERPRISE plan tier, customDomain, maxDepartments,
-- billingCycleEndsAt on Institution, and SubscriptionPayment table.
-- ============================================================

-- AlterEnum
ALTER TYPE "PlanTier" ADD VALUE IF NOT EXISTS 'ENTERPRISE';

-- CreateEnum
CREATE TYPE "PaymentGateway" AS ENUM ('KHALTI', 'ESEWA', 'FONEPAY', 'BANK_TRANSFER', 'MANUAL');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED');

-- AlterTable
ALTER TABLE "Institution"
  ADD COLUMN IF NOT EXISTS "customDomain" TEXT,
  ADD COLUMN IF NOT EXISTS "billingCycleEndsAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "maxDepartments" INTEGER NOT NULL DEFAULT 3;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Institution_customDomain_key" ON "Institution"("customDomain");

-- CreateTable
CREATE TABLE "SubscriptionPayment" (
    "id" TEXT NOT NULL,
    "institutionId" TEXT NOT NULL,
    "plan" "PlanTier" NOT NULL,
    "amountNpr" INTEGER NOT NULL,
    "gateway" "PaymentGateway" NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'COMPLETED',
    "referenceId" TEXT,
    "notes" TEXT,
    "periodStart" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubscriptionPayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SubscriptionPayment_institutionId_idx" ON "SubscriptionPayment"("institutionId");
CREATE INDEX "SubscriptionPayment_createdAt_idx" ON "SubscriptionPayment"("createdAt" DESC);

-- AddForeignKey
ALTER TABLE "SubscriptionPayment" ADD CONSTRAINT "SubscriptionPayment_institutionId_fkey"
  FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
