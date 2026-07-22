const ws = require('ws');
const { Pool, neonConfig } = require('@neondatabase/serverless');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

neonConfig.webSocketConstructor = ws;

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not defined in environment");
  process.exit(1);
}

async function main() {
  console.log("Connecting to Neon Database via WebSockets...");
  const pool = new Pool({ connectionString });
  
  const sqlStatements = [
    // 1. Add missing columns to review table
    `ALTER TABLE "review" ADD COLUMN IF NOT EXISTS "purchaseDetails" text;`,
    `ALTER TABLE "review" ADD COLUMN IF NOT EXISTS "replyComment" text;`,
    `ALTER TABLE "review" ADD COLUMN IF NOT EXISTS "replyCreatedAt" timestamp(3);`,
    `ALTER TABLE "review" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'requires_reply';`,
    `ALTER TABLE "review" ADD COLUMN IF NOT EXISTS "flaggedReason" text;`,
    
    // 2. Create review_note table
    `CREATE TABLE IF NOT EXISTS "review_note" (
      "id" text NOT NULL,
      "reviewId" text NOT NULL,
      "userId" text NOT NULL,
      "content" text NOT NULL,
      "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "review_note_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "review_note_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "review" ("id") ON DELETE CASCADE,
      CONSTRAINT "review_note_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE
    );`,
    
    // 3. Create review_snippet table
    `CREATE TABLE IF NOT EXISTS "review_snippet" (
      "id" text NOT NULL,
      "organizationId" text NOT NULL,
      "title" text NOT NULL,
      "content" text NOT NULL,
      "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "review_snippet_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "review_snippet_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization" ("id") ON DELETE CASCADE
    );`,
    
    // 4. Create notification table
    `CREATE TABLE IF NOT EXISTS "notification" (
      "id" text NOT NULL,
      "userId" text,
      "organizationId" text,
      "title" text NOT NULL,
      "body" text NOT NULL,
      "type" text NOT NULL,
      "actionUrl" text,
      "actionLabel" text,
      "isRead" boolean NOT NULL DEFAULT false,
      "isArchived" boolean NOT NULL DEFAULT false,
      "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
      "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "notification_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE,
      CONSTRAINT "notification_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization" ("id") ON DELETE CASCADE
    );`,

    // 5. Add sessionId to agent_message table
    `ALTER TABLE "agent_message" ADD COLUMN IF NOT EXISTS "sessionId" text DEFAULT 'default';`,

    // 6. Fix SONY5 discountType (FLAT Kes 500) and payoutType (10% commission)
    `UPDATE "promotion" SET "discountType" = 'FLAT', "discountValue" = 500, "payoutType" = 'PERCENTAGE', "payoutValue" = 10 WHERE "code" = 'SONY5';`,
    `UPDATE "influencer_invite" SET "discountType" = 'FLAT', "discountValue" = 500, "payoutType" = 'PERCENTAGE', "payoutValue" = 10 WHERE "codeName" = 'SONY5';`
  ];
  
  for (const sql of sqlStatements) {
    console.log(`Executing: ${sql.substring(0, 50)}...`);
    try {
      await pool.query(sql);
      console.log("Success.");
    } catch (err) {
      console.error("Execution error:", err.message);
    }
  }
  
  await pool.end();
  console.log("Database schema successfully synced.");
}

main().catch(console.error);
