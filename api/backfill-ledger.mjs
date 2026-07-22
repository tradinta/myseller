import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import * as dotenv from "dotenv";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, '../.env'), override: true });
dotenv.config({ path: resolve(__dirname, './.env'), override: true });

neonConfig.webSocketConstructor = ws;

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL env variable not found!");
  process.exit(1);
}

const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

// System Constants
const PLATFORM_REVENUE_ID = 'platform-fee-revenue';
const STRIPE_ASSET_ID = 'stripe-gateway-asset';
const MPESA_ASSET_ID = 'mpesa-gateway-asset';
const TAX_LIABILITY_ID = 'tax-liability';

async function getOrCreateUserAccount(tx, userId, name = 'User Wallet') {
  let acc = await tx.ledgerAccount.findUnique({
    where: { userId }
  });
  if (!acc) {
    acc = await tx.ledgerAccount.create({
      data: {
        name: `${name} (@${userId})`,
        type: 'LIABILITY',
        userId
      }
    });
  }
  return acc;
}

async function getOrCreateOrgAccount(tx, orgId, name = 'Merchant Account') {
  let acc = await tx.ledgerAccount.findUnique({
    where: { orgId }
  });
  if (!acc) {
    acc = await tx.ledgerAccount.create({
      data: {
        name: `${name} (Org: ${orgId})`,
        type: 'LIABILITY',
        orgId
      }
    });
  }
  return acc;
}

async function main() {
  console.log("Starting Ledger double-entry historical backfill...");

  // 1. Ensure system accounts exist
  const systemAccounts = [
    { id: PLATFORM_REVENUE_ID, name: 'Platform Revenue Account', type: 'REVENUE' },
    { id: STRIPE_ASSET_ID, name: 'Stripe Gateway Account', type: 'ASSET' },
    { id: MPESA_ASSET_ID, name: 'M-Pesa Gateway Account', type: 'ASSET' },
    { id: TAX_LIABILITY_ID, name: 'Tax Liability Account', type: 'LIABILITY' }
  ];

  for (const acc of systemAccounts) {
    await prisma.ledgerAccount.upsert({
      where: { id: acc.id },
      update: { name: acc.name, type: acc.type },
      create: { id: acc.id, name: acc.name, type: acc.type }
    });
  }

  // 2. Fetch all orders with items and analytics
  const orders = await prisma.order.findMany({
    include: {
      items: {
        include: {
          product: true
        }
      },
      analytics: true
    }
  });

  console.log(`Loaded ${orders.length} total orders to process.`);

  let createdPayments = 0;
  let createdRefunds = 0;
  let skippedOrders = 0;

  for (const order of orders) {
    const isPaid = order.paymentStatus === 'paid' || order.paymentStatus === 'refunded';
    const isRefunded = order.paymentStatus === 'refunded' || order.orderStatus === 'cancelled';

    if (!isPaid) {
      skippedOrders++;
      continue;
    }

    try {
      await prisma.$transaction(async (tx) => {
        // --- 1. BACKFILL PAYMENT ---
        const paymentExists = await tx.journalEntry.findUnique({
          where: { referenceId: order.id }
        });

        let paymentJournal = paymentExists;

        if (!paymentExists) {
          const orderTotal = Number(order.totalAmount);
          const taxCut = Number((orderTotal * 0.02).toFixed(2));
          const processingFeeCut = Number((orderTotal * 0.015).toFixed(2));
          const platformFeeCut = Number((orderTotal * 0.025).toFixed(2));

          let influencerCut = 0;
          let influencerAccount = null;

          if (order.analytics?.discountCode) {
            const promo = await tx.promotion.findFirst({
              where: { code: order.analytics.discountCode.trim().toUpperCase() },
              include: { influencer: true }
            });

            if (promo && promo.influencer) {
              const isPercent = promo.payoutType === 'PERCENTAGE';
              const payoutRate = Number(promo.payoutValue);
              influencerCut = isPercent
                ? (orderTotal * payoutRate) / 100
                : payoutRate * order.items.reduce((sum, item) => sum + item.quantity, 0);

              influencerCut = Number(influencerCut.toFixed(2));
              influencerAccount = await getOrCreateUserAccount(tx, promo.influencer.userId, `Influencer: @${promo.influencer.username}`);
            }
          }

          const totalDeductions = taxCut + processingFeeCut + platformFeeCut + influencerCut;
          const merchantShare = Number((orderTotal - totalDeductions).toFixed(2));

          // Resolve source account
          let sourceAccountId = STRIPE_ASSET_ID;
          if (order.stripeAuthCode === 'wallet' || order.cardBrand === 'wallet') {
            if (order.userId) {
              const buyerAcc = await getOrCreateUserAccount(tx, order.userId, 'Buyer Wallet');
              sourceAccountId = buyerAcc.id;
            }
          }

          const firstItem = order.items[0];
          const sellerOrgId = firstItem?.product?.organizationId || 'default-seller';
          const merchantAccount = await getOrCreateOrgAccount(tx, sellerOrgId, 'Merchant Account');

          const legs = [
            { accountId: sourceAccountId, amount: orderTotal }
          ];

          if (merchantShare > 0) {
            legs.push({ accountId: merchantAccount.id, amount: -merchantShare });
          }
          const systemFee = platformFeeCut + processingFeeCut;
          if (systemFee > 0) {
            legs.push({ accountId: PLATFORM_REVENUE_ID, amount: -Number(systemFee.toFixed(2)) });
          }
          if (taxCut > 0) {
            legs.push({ accountId: TAX_LIABILITY_ID, amount: -taxCut });
          }
          if (influencerCut > 0 && influencerAccount) {
            legs.push({ accountId: influencerAccount.id, amount: -influencerCut });
          }

          // Balance legs
          const legSum = legs.reduce((acc, leg) => acc + leg.amount, 0);
          if (Math.abs(legSum) > 0) {
            const revLeg = legs.find(l => l.accountId === PLATFORM_REVENUE_ID);
            if (revLeg) {
              revLeg.amount = Number((revLeg.amount - legSum).toFixed(2));
            }
          }

          paymentJournal = await tx.journalEntry.create({
            data: {
              referenceId: order.id,
              description: `Historical payment backfill for Order #${order.id}`
            }
          });

          for (const leg of legs) {
            await tx.ledgerLine.create({
              data: {
                journalEntryId: paymentJournal.id,
                accountId: leg.accountId,
                amount: leg.amount
              }
            });
          }

          createdPayments++;
        }

        // --- 2. BACKFILL REFUND/REVERSAL ---
        if (isRefunded) {
          const refundRef = `refund_${order.id}`;
          const refundExists = await tx.journalEntry.findUnique({
            where: { referenceId: refundRef }
          });

          if (!refundExists && paymentJournal) {
            const originalLines = await tx.ledgerLine.findMany({
              where: { journalEntryId: paymentJournal.id }
            });

            const refundJournal = await tx.journalEntry.create({
              data: {
                referenceId: refundRef,
                description: `Historical refund reversal backfill for Order #${order.id}`
              }
            });

            for (const line of originalLines) {
              await tx.ledgerLine.create({
                data: {
                  journalEntryId: refundJournal.id,
                  accountId: line.accountId,
                  amount: -Number(line.amount)
                }
              });
            }

            createdRefunds++;
          }
        }
      }, { timeout: 30000 });
    } catch (err) {
      console.error(`Error backfilling Order #${order.id}:`, err.message);
    }
  }

  console.log("Backfill operation complete!");
  console.log(`- Created Payments: ${createdPayments}`);
  console.log(`- Created Refunds/Reversals: ${createdRefunds}`);
  console.log(`- Skipped (unpaid) Orders: ${skippedOrders}`);
}

main()
  .catch(err => {
    console.error("Backfill failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
