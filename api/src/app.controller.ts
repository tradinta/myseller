import { Controller, Get, OnModuleInit } from '@nestjs/common';
import { AppService } from './app.service';
import { prisma } from './auth';

@Controller()
export class AppController implements OnModuleInit {
  constructor(private readonly appService: AppService) {}

  async onModuleInit() {
    try {
      // Auto-create passkey table if not exists
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "passkey" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "name" TEXT,
          "publicKey" TEXT NOT NULL,
          "userId" TEXT NOT NULL,
          "credentialID" TEXT NOT NULL UNIQUE,
          "counter" INTEGER NOT NULL,
          "deviceType" TEXT NOT NULL,
          "backedUp" BOOLEAN NOT NULL,
          "transports" TEXT,
          "aaguid" TEXT,
          "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `).catch(err => console.error('Failed to create passkey table:', err));

      // Ensure all schema columns exist in the existing table
      const alters = [
        `ALTER TABLE "passkey" ADD COLUMN IF NOT EXISTS "name" TEXT;`,
        `ALTER TABLE "passkey" ADD COLUMN IF NOT EXISTS "publicKey" TEXT;`,
        `ALTER TABLE "passkey" ADD COLUMN IF NOT EXISTS "userId" TEXT;`,
        `ALTER TABLE "passkey" ADD COLUMN IF NOT EXISTS "credentialID" TEXT;`,
        `ALTER TABLE "passkey" ADD COLUMN IF NOT EXISTS "counter" INTEGER;`,
        `ALTER TABLE "passkey" ADD COLUMN IF NOT EXISTS "deviceType" TEXT;`,
        `ALTER TABLE "passkey" ADD COLUMN IF NOT EXISTS "backedUp" BOOLEAN;`,
        `ALTER TABLE "passkey" ADD COLUMN IF NOT EXISTS "transports" TEXT;`,
        `ALTER TABLE "passkey" ADD COLUMN IF NOT EXISTS "aaguid" TEXT;`,
        `ALTER TABLE "passkey" ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;`,
        `ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "twoFactorEnabled" BOOLEAN DEFAULT FALSE;`,
        `ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "passwordChangedAt" TIMESTAMP WITH TIME ZONE;`,
        `ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "mpesaNumber" TEXT;`,
        `ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "cardBrand" TEXT;`,
        `ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "cardLast4" TEXT;`,
        `ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "stripeAuthCode" TEXT;`,
        `ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "mpesaNumber" TEXT;`
      ];

      for (const query of alters) {
        await prisma.$executeRawUnsafe(query).catch(err => {
          console.warn(`Failed to execute alter query: ${query}`, err.message);
        });
      }

      // Auto-create activity_log table if not exists
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "activity_log" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "userId" TEXT NOT NULL,
          "title" TEXT NOT NULL,
          "device" TEXT NOT NULL,
          "ipAddress" TEXT NOT NULL,
          "type" TEXT NOT NULL,
          "icon" TEXT NOT NULL,
          "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `).catch(err => console.error('Failed to create activity_log table:', err));

      // Auto-create wishlist table if not exists
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "wishlist" (
          "id" TEXT NOT NULL,
          "userId" TEXT NOT NULL,
          "productId" TEXT NOT NULL,
          "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY ("id"),
          CONSTRAINT "wishlist_user_product_unique" UNIQUE ("userId", "productId")
        );
      `).catch(err => console.error('Failed to create wishlist table:', err));

      // Auto-create product_view table if not exists
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "product_view" (
          "id" TEXT NOT NULL,
          "productId" TEXT NOT NULL,
          "userId" TEXT,
          "ipAddress" TEXT,
          "userAgent" TEXT,
          "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY ("id")
        );
      `).catch(err => console.error('Failed to create product_view table:', err));

      // Auto-create cart_item table if not exists
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "cart_item" (
          "id" TEXT NOT NULL,
          "userId" TEXT NOT NULL,
          "productId" TEXT NOT NULL,
          "quantity" INTEGER NOT NULL DEFAULT 1,
          "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY ("id"),
          CONSTRAINT "cart_item_user_product_unique" UNIQUE ("userId", "productId")
        );
      `).catch(err => console.error('Failed to create cart_item table:', err));

      // Auto-create order table if not exists
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "order" (
          "id" TEXT NOT NULL,
          "userId" TEXT,
          "guestEmail" TEXT,
          "guestPhone" TEXT,
          "customerName" TEXT NOT NULL,
          "deliveryAddress" TEXT NOT NULL,
          "paymentMethod" TEXT NOT NULL DEFAULT 'mpesa',
          "paymentStatus" TEXT NOT NULL DEFAULT 'pending',
          "orderStatus" TEXT NOT NULL DEFAULT 'pending',
          "totalAmount" DECIMAL(12,2) NOT NULL,
          "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY ("id")
        );
      `).catch(err => console.error('Failed to create order table:', err));

      // Auto-create order_item table if not exists
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "order_item" (
          "id" TEXT NOT NULL,
          "orderId" TEXT NOT NULL,
          "productId" TEXT NOT NULL,
          "quantity" INTEGER NOT NULL,
          "price" DECIMAL(12,2) NOT NULL,
          "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY ("id")
        );
      `).catch(err => console.error('Failed to create order_item table:', err));

      // Auto-create purchase_analytics table if not exists
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "purchase_analytics" (
          "id" TEXT NOT NULL,
          "orderId" TEXT NOT NULL UNIQUE,
          "buyerId" TEXT,
          "buyerEmail" TEXT NOT NULL,
          "buyerPhone" TEXT NOT NULL,
          "sellerId" TEXT NOT NULL,
          "productId" TEXT NOT NULL,
          "productSku" TEXT NOT NULL,
          "quantity" INTEGER NOT NULL,
          "unitPrice" DECIMAL(12,2) NOT NULL,
          "totalAmount" DECIMAL(12,2) NOT NULL,
          "paymentMethod" TEXT NOT NULL,
          "transactionStatus" TEXT NOT NULL,
          "deliveryLocation" TEXT NOT NULL,
          "userAgent" TEXT,
          "ipAddress" TEXT,
          "referrerSource" TEXT,
          "discountCode" TEXT,
          "purchaseDurationSeconds" INTEGER,
          "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY ("id")
        );
      `).catch(err => console.error('Failed to create purchase_analytics table:', err));

      // Auto-create conversation table
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "conversation" (
          "id" TEXT NOT NULL,
          "buyerId" TEXT NOT NULL,
          "organizationId" TEXT NOT NULL,
          "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY ("id"),
          CONSTRAINT "conversation_buyer_org_unique" UNIQUE ("buyerId", "organizationId")
        );
      `).catch(err => console.error('Failed to create conversation table:', err));

      // Auto-create chat_message table
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "chat_message" (
          "id" TEXT NOT NULL,
          "conversationId" TEXT NOT NULL,
          "senderId" TEXT NOT NULL,
          "senderType" TEXT NOT NULL,
          "content" TEXT,
          "fileUrl" TEXT,
          "fileName" TEXT,
          "fileType" TEXT,
          "fileSize" INTEGER,
          "status" TEXT NOT NULL DEFAULT 'SENT',
          "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY ("id")
        );
      `).catch(err => console.error('Failed to create chat_message table:', err));

      // Auto-create user_presence table
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "user_presence" (
          "userId" TEXT NOT NULL,
          "isOnline" BOOLEAN NOT NULL DEFAULT FALSE,
          "lastSeen" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY ("userId")
        );
      `).catch(err => console.error('Failed to create user_presence table:', err));

      // Auto-create user_address table
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "user_address" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "userId" TEXT NOT NULL,
          "county" TEXT NOT NULL,
          "town" TEXT NOT NULL,
          "address" TEXT NOT NULL,
          "isDefault" BOOLEAN NOT NULL DEFAULT FALSE,
          "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `).catch(err => console.error('Failed to create user_address table:', err));

      console.log("[DB SCHEMA] Database table structures verified and synced.");
    } catch (err: any) {
      console.error("Failed to run DB migrations:", err.message);
    }
  }

  @Get('health')
  getHealth() {
    return this.appService.getHealth();
  }
}
