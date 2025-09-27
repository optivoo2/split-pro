-- Add billing placeholders for future SaaS features
-- This migration adds plan tracking and billing event logging without affecting current functionality

-- Add plan fields to User table
ALTER TABLE "User" ADD COLUMN "plan" TEXT NOT NULL DEFAULT 'beta-free';
ALTER TABLE "User" ADD COLUMN "planExpiresAt" TIMESTAMP(3);

-- Create BillingEvent table for usage tracking
CREATE TABLE "BillingEvent" (
    "id" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "eventType" TEXT NOT NULL,
    "metadata" JSONB,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BillingEvent_pkey" PRIMARY KEY ("id")
);

-- Add indexes for efficient querying
CREATE INDEX "BillingEvent_userId_createdAt_idx" ON "BillingEvent"("userId", "createdAt");
CREATE INDEX "BillingEvent_eventType_createdAt_idx" ON "BillingEvent"("eventType", "createdAt");

-- Add foreign key constraint
ALTER TABLE "BillingEvent" ADD CONSTRAINT "BillingEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
