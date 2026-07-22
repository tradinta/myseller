import { prisma } from '../../auth';
import { BadRequestException } from '@nestjs/common';

export class Ledger {
  // System Account ID Constants
  static readonly PLATFORM_REVENUE_ID = 'platform-fee-revenue';
  static readonly STRIPE_ASSET_ID = 'stripe-gateway-asset';
  static readonly MPESA_ASSET_ID = 'mpesa-gateway-asset';
  static readonly TAX_LIABILITY_ID = 'tax-liability';
  static readonly ESCROW_ID = 'platform-escrow';

  static systemAccountsCreated = false;

  static async ensureSystemAccounts(tx: any = prisma) {
    if (this.systemAccountsCreated) return;
    const systemAccounts = [
      { id: this.PLATFORM_REVENUE_ID, name: 'Platform Revenue Account', type: 'REVENUE' as const },
      { id: this.STRIPE_ASSET_ID, name: 'Stripe Gateway Account', type: 'ASSET' as const },
      { id: this.MPESA_ASSET_ID, name: 'M-Pesa Gateway Account', type: 'ASSET' as const },
      { id: this.TAX_LIABILITY_ID, name: 'Tax Liability Account', type: 'LIABILITY' as const },
      { id: this.ESCROW_ID, name: 'Platform Escrow Account', type: 'LIABILITY' as const }
    ];

    for (const acc of systemAccounts) {
      await tx.ledgerAccount.upsert({
        where: { id: acc.id },
        update: { name: acc.name, type: acc.type },
        create: { id: acc.id, name: acc.name, type: acc.type }
      });
    }
    this.systemAccountsCreated = true;
  }

  static async getOrCreateUserAccount(userId: string, name: string = 'User Wallet', tx: any = prisma) {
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

  static async getOrCreateOrgAccount(orgId: string, name: string = 'Merchant Account', tx: any = prisma) {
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

  static async recordEntry(
    tx: any,
    referenceId: string,
    description: string,
    legs: { accountId: string; amount: number }[]
  ) {
    // 1. Ensure system accounts exist
    await this.ensureSystemAccounts(tx);

    // 2. Validate that the sum of all legs is exactly zero (with epsilon check for floating-point inaccuracies)
    const sum = legs.reduce((acc, leg) => acc + leg.amount, 0);
    if (Math.abs(sum) > 0.01) {
      throw new BadRequestException(`Double-entry ledger error: Journal entry is not balanced. Sum is ${sum}. Must be 0.00.`);
    }

    // 3. Upsert/Create JournalEntry
    const journal = await tx.journalEntry.upsert({
      where: { referenceId },
      update: { description },
      create: { referenceId, description }
    });

    // 4. Delete any existing lines for this journal (to allow idempotent updates/reversals)
    await tx.ledgerLine.deleteMany({
      where: { journalEntryId: journal.id }
    });

    // 5. Create new ledger lines in bulk
    await tx.ledgerLine.createMany({
      data: legs.map(leg => ({
        journalEntryId: journal.id,
        accountId: leg.accountId,
        amount: leg.amount
      }))
    });

    // 6. Sync corresponding User/Merchant Wallet balance cache
    const accountIds = legs.map(l => l.accountId);
    const accounts = await tx.ledgerAccount.findMany({
      where: { id: { in: accountIds } }
    });

    for (const leg of legs) {
      const acc = accounts.find((a: any) => a.id === leg.accountId);
      if (acc) {
        if (acc.userId) {
          // Liability account decreases with DEBIT (+) and increases with CREDIT (-).
          // User Wallet balance cache represents credit as positive cash.
          const balanceChange = -Number(leg.amount);
          
          let wallet = await tx.wallet.findUnique({ where: { userId: acc.userId } });
          if (!wallet) {
            wallet = await tx.wallet.create({
              data: { userId: acc.userId, balance: 0.00, currency: 'KES' }
            });
          }
          await tx.wallet.update({
            where: { id: wallet.id },
            data: { balance: { increment: balanceChange } }
          });
        } else if (acc.orgId) {
          const balanceChange = -Number(leg.amount);
          
          const ownerMember = await tx.member.findFirst({
            where: { organizationId: acc.orgId, role: { in: ['owner', 'OWNER'] } }
          });
          if (ownerMember?.userId) {
            let wallet = await tx.wallet.findUnique({ where: { userId: ownerMember.userId } });
            if (!wallet) {
              wallet = await tx.wallet.create({
                data: { userId: ownerMember.userId, balance: 0.00, currency: 'KES' }
              });
            }
            await tx.wallet.update({
              where: { id: wallet.id },
              data: { balance: { increment: balanceChange } }
            });
          }
        }
      }
    }

    return journal;
  }

  static async recordCheckoutPayment(
    tx: any,
    order: any,
    discountCodeUsed: string | null | undefined,
    paymentMethod: string
  ) {
    const orderTotal = Number(order.totalAmount);
    
    // 1. Calculate cuts
    const taxCut = Number((orderTotal * 0.02).toFixed(2));
    const processingFeeCut = Number((orderTotal * 0.015).toFixed(2));
    const platformFeeCut = Number((orderTotal * 0.025).toFixed(2));
    
    // 2. Calculate influencer commission
    let influencerCut = 0;
    let influencerAccount: any = null;
    let promoId: string | null = null;

    if (discountCodeUsed) {
      const promo = await tx.promotion.findUnique({
        where: { code: discountCodeUsed.trim().toUpperCase() },
        include: { influencer: true }
      });

      if (promo && promo.influencerId && promo.influencer) {
        promoId = promo.id;
        const totalRevenueDriven = orderTotal;
        const isPercent = promo.payoutType === 'PERCENTAGE';
        const payoutRate = Number(promo.payoutValue);
        influencerCut = isPercent
          ? (totalRevenueDriven * payoutRate) / 100
          : payoutRate * order.items.reduce((sum: number, item: any) => sum + item.quantity, 0);

        influencerCut = Number(influencerCut.toFixed(2));
        
        // Get or create influencer's ledger account
        influencerAccount = await this.getOrCreateUserAccount(
          promo.influencer.userId,
          `Influencer: @${promo.influencer.username}`,
          tx
        );
      }
    }

    const totalDeductions = taxCut + processingFeeCut + platformFeeCut + influencerCut;
    // Merchant gets the rest
    const merchantShare = Number((orderTotal - totalDeductions).toFixed(2));

    // 3. Resolve account IDs
    // Resolve payment source account
    let sourceAccountId = this.STRIPE_ASSET_ID;
    if (paymentMethod === 'wallet') {
      if (!order.userId) {
        throw new BadRequestException('Wallet payment requires a userId');
      }
      const buyerAccount = await this.getOrCreateUserAccount(order.userId, 'Buyer Wallet', tx);
      sourceAccountId = buyerAccount.id;
    } else if (paymentMethod === 'mpesa') {
      sourceAccountId = this.MPESA_ASSET_ID;
    }

    // Resolve merchant account
    const firstItem = order.items[0];
    const sellerOrgId = firstItem?.product?.organizationId || 'default-seller';
    const merchantAccount = await this.getOrCreateOrgAccount(sellerOrgId, 'Merchant Account', tx);

    // 4. Construct double-entry legs
    // Debit (+) source account
    const legs = [
      { accountId: sourceAccountId, amount: orderTotal }
    ];

    // Credit (-) destinations
    if (merchantShare > 0) {
      legs.push({ accountId: merchantAccount.id, amount: -merchantShare });
    }
    const systemFee = platformFeeCut + processingFeeCut;
    if (systemFee > 0) {
      legs.push({ accountId: this.PLATFORM_REVENUE_ID, amount: -Number(systemFee.toFixed(2)) });
    }
    if (taxCut > 0) {
      legs.push({ accountId: this.TAX_LIABILITY_ID, amount: -taxCut });
    }
    if (influencerCut > 0 && influencerAccount) {
      legs.push({ accountId: influencerAccount.id, amount: -influencerCut });
    }

    // 5. Epsilon adjustment: ensure the sum is exactly 0.00 by absorbing any minor decimal rounding remainder into Platform Revenue
    const legSum = legs.reduce((acc, leg) => acc + leg.amount, 0);
    if (Math.abs(legSum) > 0) {
      const revenueLeg = legs.find(l => l.accountId === this.PLATFORM_REVENUE_ID);
      if (revenueLeg) {
        revenueLeg.amount = Number((revenueLeg.amount - legSum).toFixed(2));
      }
    }

    // 6. Record journal entry
    await this.recordEntry(
      tx,
      order.id,
      `Split checkout payment for Order #${order.id} via ${paymentMethod.toUpperCase()}`,
      legs
    );

    // 7. Update promotion stats if a promo code was used
    if (promoId) {
      await tx.promotion.update({
        where: { id: promoId },
        data: {
          usesCount: { increment: 1 },
          totalRevenue: { increment: orderTotal },
          totalPayout: { increment: influencerCut }
        }
      });
    }
  }

  static async recordRefund(tx: any, orderId: string, reason: string) {
    const originalJournal = await tx.journalEntry.findUnique({
      where: { referenceId: orderId },
      include: { lines: true }
    });

    if (!originalJournal) {
      return; // If no original journal entry, nothing to reverse
    }

    // Create a new journal entry for the refund containing reversed amounts
    const refundLegs = originalJournal.lines.map((line: any) => ({
      accountId: line.accountId,
      amount: -Number(line.amount)
    }));

    // Record the reversal journal entry
    await this.recordEntry(
      tx,
      `refund_${orderId}`,
      `Reversal/Refund for Order #${orderId} (Reason: ${reason})`,
      refundLegs
    );

    // Also decrement promo usages if it was tracked
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: { include: { product: true } } }
    });

    const analytics = await tx.purchaseAnalytics.findUnique({
      where: { orderId }
    });

    if (analytics?.discountCode) {
      const promo = await tx.promotion.findFirst({
        where: { code: analytics.discountCode.trim().toUpperCase() }
      });
      if (promo) {
        const orderTotal = Number(order.totalAmount);
        const isPercent = promo.payoutType === 'PERCENTAGE';
        const payoutRate = Number(promo.payoutValue);
        let influencerCut = isPercent
          ? (orderTotal * payoutRate) / 100
          : payoutRate * order.items.reduce((sum: number, item: any) => sum + item.quantity, 0);

        influencerCut = Number(influencerCut.toFixed(2));

        await tx.promotion.update({
          where: { id: promo.id },
          data: {
            usesCount: { decrement: 1 },
            totalRevenue: { decrement: orderTotal },
            totalPayout: { decrement: influencerCut }
          }
        });
      }
    }
  }
}
