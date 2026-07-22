import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Req,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
  Inject,
} from '@nestjs/common';
import { Request } from 'express';
import { prisma, auth } from '../../auth';
import { NotificationsService } from '../notifications/notifications.service';

import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';

@Controller('api/influencers')
@UseGuards(AuthGuard)
export class InfluencersController {

  constructor(
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService
  ) {}
  
  private async getAuthUser(req: Request) {
    const headers = new Headers();
    if (req.headers.cookie) {
      headers.set('cookie', req.headers.cookie as string);
    }
    if (req.headers.authorization) {
      headers.set('authorization', req.headers.authorization as string);
    }

    try {
      const session = await auth.api.getSession({ headers });
      return session?.user || null;
    } catch {
      return null;
    }
  }

  @Get('profile')
  async getProfile(@Req() req: Request) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Please authenticate to view profile.');
    }

    const profile = await prisma.influencerProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      return { profile: null };
    }

    return { profile };
  }

  @Get('username-available')
  async checkUsername(@Query('username') username: string) {
    if (!username) {
      throw new BadRequestException('Username query parameter is required.');
    }

    const cleaned = username.trim().toLowerCase().replace('@', '');
    const count = await prisma.influencerProfile.count({
      where: { username: cleaned },
    });

    return { available: count === 0 };
  }

  @Post('onboard')
  async onboard(@Req() req: Request, @Body() body: { username: string; bio?: string }) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required for onboarding.');
    }

    const { username, bio } = body;
    if (!username) {
      throw new BadRequestException('Username is required.');
    }

    const cleanedUsername = username.trim().toLowerCase().replace('@', '');
    if (cleanedUsername.length < 3) {
      throw new BadRequestException('Username must be at least 3 characters.');
    }

    // Check availability
    const existing = await prisma.influencerProfile.findUnique({
      where: { username: cleanedUsername },
    });

    if (existing) {
      throw new BadRequestException('Username is already taken.');
    }

    try {
      const profile = await prisma.influencerProfile.create({
        data: {
          userId: user.id,
          username: cleanedUsername,
          bio: bio || '',
        },
      });

      return { success: true, profile };
    } catch (err: any) {
      throw new BadRequestException(`Failed to create influencer profile: ${err.message}`);
    }
  }

  @Get('invites')
  async getInvites(@Req() req: Request) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required.');
    }

    const profile = await prisma.influencerProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      return [];
    }

    return prisma.influencerInvite.findMany({
      where: { influencerId: profile.id, status: 'PENDING' },
      include: {
        organization: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('invites/:id/accept')
  async acceptInvite(@Req() req: Request, @Param('id') inviteId: string) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required.');
    }

    const profile = await prisma.influencerProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      throw new BadRequestException('Influencer profile not found. Please onboard first.');
    }

    const invite = await prisma.influencerInvite.findUnique({
      where: { id: inviteId },
    });

    if (!invite || invite.influencerId !== profile.id) {
      throw new NotFoundException('Invitation not found.');
    }

    if (invite.status !== 'PENDING') {
      throw new BadRequestException('Invitation has already been processed.');
    }

    // 1. Accept Invitation
    await prisma.influencerInvite.update({
      where: { id: inviteId },
      data: { status: 'ACCEPTED' },
    });

    // 2. Activate or Create Promotion Campaign
    const existingPromo = await prisma.promotion.findFirst({
      where: { code: invite.codeName.toUpperCase() }
    });

    let promotion;
    if (existingPromo) {
      promotion = await prisma.promotion.update({
        where: { id: existingPromo.id },
        data: {
          influencerId: profile.id,
          discountType: invite.discountType,
          discountValue: invite.discountValue,
          payoutType: invite.payoutType,
          payoutValue: invite.payoutValue,
          status: 'ACTIVE'
        }
      });
    } else {
      promotion = await prisma.promotion.create({
        data: {
          organizationId: invite.organizationId,
          influencerId: profile.id,
          code: invite.codeName.toUpperCase(),
          type: 'CODE',
          discountType: invite.discountType,
          discountValue: invite.discountValue,
          payoutType: invite.payoutType,
          payoutValue: invite.payoutValue,
          scope: invite.scope,
          scopeProductIds: invite.scopeProductIds || [],
          status: 'ACTIVE',
        },
      });
    }

    // Dispatch campaign_accept notification to the organization
    try {
      await this.notificationsService.createNotification({
        organizationId: invite.organizationId,
        title: `Campaign Invite Accepted`,
        body: `Influencer @${profile.username} accepted your invite for code ${invite.codeName.toUpperCase()}.`,
        type: 'campaign_accept',
        actionUrl: `/marketing/affiliates`,
        actionLabel: `View Campaign`,
        metadata: { influencerId: profile.id, inviteId, code: invite.codeName }
      });
    } catch (errNotif: any) {
      console.error('Failed to send campaign acceptance notification:', errNotif.message);
    }

    return { success: true, promotion };
  }

  @Post('invites/:id/decline')
  async declineInvite(@Req() req: Request, @Param('id') inviteId: string) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required.');
    }

    const profile = await prisma.influencerProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      throw new BadRequestException('Influencer profile not found.');
    }

    const invite = await prisma.influencerInvite.findUnique({
      where: { id: inviteId },
    });

    if (!invite || invite.influencerId !== profile.id) {
      throw new NotFoundException('Invitation not found.');
    }

    await prisma.influencerInvite.update({
      where: { id: inviteId },
      data: { status: 'DECLINED' },
    });

    return { success: true };
  }

  @Get('campaigns')
  async getCampaigns(@Req() req: Request, @Query('status') status?: string) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required.');
    }

    const profile = await prisma.influencerProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      return [];
    }

    // Active = not hidden by influencer, Archived = hidden by influencer
    const isArchived = status === 'ARCHIVED';

    const promotions = await prisma.promotion.findMany({
      where: {
        influencerId: profile.id,
        hiddenByInfluencer: isArchived,
        // Active view: show active and paused. Archived view: show everything hidden or expired.
        ...(isArchived ? {} : { status: { in: ['ACTIVE', 'PAUSED'] } }),
      },
      include: {
        organization: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Compute real stats from PurchaseAnalytics (source of truth)
    const codes = promotions.map(p => p.code);
    const paidSales = codes.length > 0
      ? await prisma.purchaseAnalytics.findMany({
          where: {
            discountCode: { in: codes, mode: 'insensitive' },
            transactionStatus: 'paid',
          },
        })
      : [];

    return promotions.map(promo => {
      const promoSales = paidSales.filter(s => s.discountCode?.trim().toUpperCase() === promo.code.trim().toUpperCase());
      const realUsesCount = promoSales.length;
      const realTotalRevenue = promoSales.reduce((sum, s) => sum + Number(s.totalAmount), 0);

      const isPercent = promo.payoutType === 'PERCENTAGE';
      const payoutRate = Number(promo.payoutValue);
      const realTotalPayout = promoSales.reduce((sum, s) => {
        return sum + (isPercent
          ? (Number(s.totalAmount) * payoutRate) / 100
          : payoutRate * s.quantity);
      }, 0);

      return {
        ...promo,
        usesCount: realUsesCount,
        totalRevenue: realTotalRevenue.toFixed(2),
        totalPayout: realTotalPayout.toFixed(2),
      };
    });
  }

  @Post('campaigns/:id/archive')
  async archiveCampaign(@Req() req: Request, @Param('id') campaignId: string) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required.');
    }

    const profile = await prisma.influencerProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      throw new BadRequestException('Influencer profile not found.');
    }

    const campaign = await prisma.promotion.findUnique({
      where: { id: campaignId },
    });

    if (!campaign || campaign.influencerId !== profile.id) {
      throw new NotFoundException('Campaign not found.');
    }

    await prisma.promotion.update({
      where: { id: campaignId },
      data: { hiddenByInfluencer: true },
    });

    return { success: true };
  }

  @Get('earnings')
  async getEarnings(@Req() req: Request) {
    const user = await this.getAuthUser(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required.');
    }

    const profile = await prisma.influencerProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      return { totalEarnings: 0, pendingBalance: 0, transactions: [] };
    }

    // Load campaigns to calculate aggregate statistics
    const campaigns = await prisma.promotion.findMany({
      where: { influencerId: profile.id },
    });

    const codes = campaigns.map(c => c.code);

    const sales = codes.length > 0
      ? await prisma.purchaseAnalytics.findMany({
          where: {
            discountCode: { in: codes, mode: 'insensitive' },
            transactionStatus: 'paid',
          },
          orderBy: { createdAt: 'desc' },
        })
      : [];

    // Map sales to earnings ledger entries
    const transactions = sales.map(sale => {
      const campaign = campaigns.find(c => c.code.trim().toUpperCase() === sale.discountCode?.trim().toUpperCase());
      const isPercent = campaign?.payoutType === 'PERCENTAGE';
      const rate = Number(campaign?.payoutValue || 0);
      const earned = isPercent 
        ? (Number(sale.totalAmount) * rate) / 100 
        : rate * sale.quantity;

      return {
        id: sale.id,
        orderId: sale.orderId,
        date: sale.createdAt,
        code: sale.discountCode,
        amount: sale.totalAmount,
        earned,
      };
    });

    const totalEarnings = transactions.reduce((sum, t) => sum + t.earned, 0);
    // No withdrawal system yet — all earnings are pending
    const pendingBalance = totalEarnings;

    return {
      totalEarnings,
      pendingBalance,
      transactions,
    };
  }
}
