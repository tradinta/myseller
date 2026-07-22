ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "isSuspended" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "conversation" ADD COLUMN IF NOT EXISTS "isResolved" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "conversation" ADD COLUMN IF NOT EXISTS "isModeratorTicket" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS "report" (
  "id" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "report_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "statement" (
  "id" TEXT NOT NULL,
  "orgId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "period" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'closed',
  "gross" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "fees" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "platform" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "marketing" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "tax" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "net" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "generatedDate" TEXT NOT NULL,
  "year" INTEGER NOT NULL,
  "downloadUrl" TEXT,
  "taxType" TEXT,
  "kraPin" TEXT,
  "ordersCount" INTEGER NOT NULL DEFAULT 0,
  "startDate" TEXT,
  "endDate" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "statement_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "stock_history" (
  "id" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "productTitle" TEXT NOT NULL,
  "oldQuantity" INTEGER NOT NULL,
  "newQuantity" INTEGER NOT NULL,
  "change" TEXT NOT NULL,
  "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "stock_history_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "category_view" (
  "id" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "userId" TEXT,
  "userAgent" TEXT,
  "ip" TEXT,
  "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "category_view_pkey" PRIMARY KEY ("id")
);
