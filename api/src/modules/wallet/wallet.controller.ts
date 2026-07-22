import { Controller, Get, Post, Body, Query, BadRequestException, OnModuleInit, UseGuards } from '@nestjs/common';
import { prisma } from '../../auth';
import { Ledger } from './ledger.service';
import { AuthGuard } from '../../guards/auth.guard';

@Controller('api/wallet')
@UseGuards(AuthGuard)
export class WalletController implements OnModuleInit {


  onModuleInit() {
    // Start background verification check every 1 hour (3600000 ms)
    setInterval(async () => {
      try {
        console.log('[Ledger Verification] Running background integrity check...');
        const result = await this.validateLedgerIntegrity();
        if (!result.balanced) {
          console.error(`[Ledger Alert] Ledger imbalance detected! Discrepancy: ${result.discrepancy}. Details:`, result.errors);
        } else {
          console.log('[Ledger Verification] Success: All ledger lines are fully balanced.');
        }
      } catch (err: any) {
        console.error('[Ledger Verification] Background integrity check failed to run:', err.message);
      }
    }, 3600000);
  }

  async validateLedgerIntegrity() {
    const lines = await prisma.ledgerLine.findMany();
    const sum = lines.reduce((acc, line) => acc + Number(line.amount), 0);
    const roundedSum = Number(sum.toFixed(4));
    
    const journalEntries = await prisma.journalEntry.findMany({
      include: { lines: true }
    });

    const unbalancedJournals = [];
    for (const journal of journalEntries) {
      const journalSum = journal.lines.reduce((acc, line) => acc + Number(line.amount), 0);
      if (Math.abs(journalSum) > 0.01) {
        unbalancedJournals.push({
          id: journal.id,
          referenceId: journal.referenceId,
          description: journal.description,
          discrepancy: journalSum
        });
      }
    }

    return {
      balanced: Math.abs(roundedSum) < 0.01 && unbalancedJournals.length === 0,
      discrepancy: roundedSum,
      errors: unbalancedJournals
    };
  }

  @Get('validate')
  async getLedgerValidation() {
    try {
      const result = await this.validateLedgerIntegrity();
      return result;
    } catch (err: any) {
      throw new BadRequestException(`Validation check failed: ${err.message}`);
    }
  }

  @Get('trial-balance')
  async getTrialBalance() {
    try {
      const accounts = await prisma.ledgerAccount.findMany({
        include: {
          lines: true
        }
      });

      let totalDebit = 0;
      let totalCredit = 0;
      let escrowAssets = 0;
      let platformRevenue = 0;
      let taxLiability = 0;
      let userWallets = 0;

      const mappedAccounts = accounts.map((acc: any) => {
        const netSum = acc.lines.reduce((sum: number, line: any) => sum + Number(line.amount), 0);
        
        let debit = 0;
        let credit = 0;

        if (netSum > 0) {
          debit = Number(netSum.toFixed(2));
        } else if (netSum < 0) {
          credit = Number((-netSum).toFixed(2));
        }

        totalDebit += debit;
        totalCredit += credit;

        if (acc.id === Ledger.STRIPE_ASSET_ID || acc.id === Ledger.MPESA_ASSET_ID) {
          escrowAssets += netSum;
        } else if (acc.id === Ledger.PLATFORM_REVENUE_ID) {
          platformRevenue += -netSum;
        } else if (acc.id === Ledger.TAX_LIABILITY_ID) {
          taxLiability += -netSum;
        } else if (acc.userId || acc.orgId) {
          userWallets += -netSum;
        }

        return {
          id: acc.id,
          name: acc.name,
          type: acc.type,
          debit,
          credit
        };
      });

      return {
        accounts: mappedAccounts,
        summary: {
          totalDebit: Number(totalDebit.toFixed(2)),
          totalCredit: Number(totalCredit.toFixed(2)),
          escrowAssets: Number(escrowAssets.toFixed(2)),
          platformRevenue: Number(platformRevenue.toFixed(2)),
          taxLiability: Number(taxLiability.toFixed(2)),
          userWallets: Number(userWallets.toFixed(2))
        }
      };
    } catch (err: any) {
      throw new BadRequestException(`Failed to retrieve trial balance: ${err.message}`);
    }
  }

  
  // Get wallet balance and transactions. Auto-creates wallet if not found.
  @Get()
  async getWallet(@Query('userId') userId: string) {
    if (!userId) {
      throw new BadRequestException('userId is required');
    }

    try {
      let wallet = await prisma.wallet.findUnique({
        where: { userId },
        include: {
          transactions: {
            orderBy: { createdAt: 'desc' }
          }
        }
      });

      if (!wallet) {
        // Create default wallet
        wallet = await prisma.wallet.create({
          data: {
            userId,
            balance: 0.00,
            currency: 'KES'
          },
          include: {
            transactions: true
          }
        });
      }

      const finalWallet = wallet;

      // Fetch associated orders to attach paymentMethod and partnerShare details
      const orderIds = (finalWallet.transactions || []).map(t => t.referenceId).filter(Boolean) as string[];
      const associatedOrders = await prisma.order.findMany({
        where: { id: { in: orderIds } },
        include: {
          analytics: true,
          items: {
            include: {
              product: true
            }
          }
        }
      });

      // Map transactions with resolved order fields
      const transactionsWithMetadata = await Promise.all((finalWallet.transactions || []).map(async (tx) => {
        const order = associatedOrders.find(o => o.id === tx.referenceId);
        let paymentMethod = 'card';
        let partnerShare = 0;

        if (order) {
          paymentMethod = order.paymentMethod || 'card';

          if (order.analytics?.discountCode) {
            const promo = await prisma.promotion.findFirst({
              where: { code: order.analytics.discountCode.trim().toUpperCase() }
            });
            if (promo) {
              const totalRevenueDriven = Number(order.totalAmount);
              const isPercent = promo.payoutType === 'PERCENTAGE';
              const payoutRate = Number(promo.payoutValue);
              partnerShare = isPercent
                ? (totalRevenueDriven * payoutRate) / 100
                : payoutRate * order.items.reduce((sum, item) => sum + item.quantity, 0);
            }
          }
        }

        let mappedStatus = tx.status;
        if (tx.type === 'MERCHANT_SALE' && order?.paymentStatus === 'refunded') {
          mappedStatus = 'REFUNDED';
        }

        return {
          id: tx.id,
          walletId: tx.walletId,
          type: tx.type,
          amount: tx.amount,
          referenceId: tx.referenceId,
          description: tx.description,
          status: mappedStatus,
          createdAt: tx.createdAt,
          idempotencyKey: tx.idempotencyKey,
          paymentMethod,
          partnerShare
        };
      }));

      return {
        id: finalWallet.id,
        userId: finalWallet.userId,
        balance: finalWallet.balance,
        currency: finalWallet.currency,
        createdAt: finalWallet.createdAt,
        updatedAt: finalWallet.updatedAt,
        transactions: transactionsWithMetadata
      };
    } catch (err: any) {
      console.error('Failed to get wallet:', err.message);
      throw new BadRequestException(`Failed to retrieve wallet: ${err.message}`);
    }
  }

  @Post('withdraw')
  async withdraw(@Body() body: { userId: string; amount: number; destType: string; destName: string; destSub: string }) {
    const { userId, amount, destType, destName, destSub } = body;
    if (!userId || !amount || amount <= 0) {
      throw new BadRequestException('userId and positive amount are required');
    }

    try {
      const wallet = await prisma.wallet.findUnique({
        where: { userId }
      });

      if (!wallet) {
        throw new BadRequestException('Wallet not found');
      }

      if (Number(wallet.balance) < amount) {
        throw new BadRequestException('Insufficient funds');
      }

      const withdrawTx = await prisma.$transaction(async (tx) => {
        const userAccount = await Ledger.getOrCreateUserAccount(userId, 'User Wallet', tx);

        const referenceId = `withdraw_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const description = `Payout of ${amount} KES to ${destType} (${destName} ${destSub})`;
        
        await Ledger.recordEntry(tx, referenceId, description, [
          { accountId: userAccount.id, amount: amount },
          { accountId: Ledger.STRIPE_ASSET_ID, amount: -amount }
        ]);

        return {
          id: referenceId,
          walletId: wallet.id,
          type: 'WITHDRAWAL',
          amount: -amount,
          description,
          status: 'COMPLETED'
        };
      }, {
        maxWait: 15000,
        timeout: 35000
      });

      return { success: true, transaction: withdrawTx };
    } catch (err: any) {
      throw new BadRequestException(`Withdrawal failed: ${err.message}`);
    }
  }

  @Post('deposit')
  async deposit(@Body() body: { userId: string; amount: number }) {
    const { userId, amount } = body;
    if (!userId || !amount || amount <= 0) {
      throw new BadRequestException('userId and positive amount are required');
    }

    try {
      let wallet = await prisma.wallet.findUnique({
        where: { userId }
      });

      if (!wallet) {
        wallet = await prisma.wallet.create({
          data: {
            userId,
            balance: 0.00,
            currency: 'KES'
          }
        });
      }

      const depositTx = await prisma.$transaction(async (tx) => {
        const userAccount = await Ledger.getOrCreateUserAccount(userId, 'User Wallet', tx);

        const referenceId = `deposit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const description = `Deposit of ${amount} KES to Treasury`;

        await Ledger.recordEntry(tx, referenceId, description, [
          { accountId: Ledger.STRIPE_ASSET_ID, amount: amount },
          { accountId: userAccount.id, amount: -amount }
        ]);

        return {
          id: referenceId,
          walletId: wallet.id,
          type: 'DEPOSIT',
          amount: amount,
          description,
          status: 'COMPLETED'
        };
      }, {
        maxWait: 15000,
        timeout: 35000
      });

      return { success: true, transaction: depositTx };
    } catch (err: any) {
      throw new BadRequestException(`Deposit failed: ${err.message}`);
    }
  }

}

