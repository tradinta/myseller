import {
  Controller,
  Get,
  Post,
  Param,
  BadRequestException,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { prisma } from '../../auth';
import { AuthGuard } from '../../guards/auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { Roles } from '../../guards/roles.decorator';
@Controller('api/moderator')
@UseGuards(AuthGuard, RolesGuard)
@Roles('moderator', 'admin')
export class ModeratorController {


  @Get('stats')
  async getStats() {
    try {
      const openConversations = await prisma.conversation.count();
      const suspendedCount = await prisma.user.count({ where: { isSuspended: true } });
      
      const shops = await prisma.organization.findMany();
      let pendingShopAudits = 0;
      let activeMerchants = 0;

      for (const shop of shops) {
        if (!shop.isArchived) {
          activeMerchants++;
        }
        let isVerified = false;
        if (shop.metadata) {
          try {
            const meta = JSON.parse(shop.metadata);
            isVerified = meta.verified === true || meta.verified === 'true';
          } catch {}
        }
        if (!isVerified) {
          pendingShopAudits++;
        }
      }

      return {
        openTickets: openConversations,
        pendingShopAudits,
        activeMerchants,
        suspendedAccounts: suspendedCount,
      };
    } catch (err: any) {
      throw new BadRequestException(`Failed to retrieve stats: ${err.message}`);
    }
  }

  @Get('users')
  async getUsers() {
    try {
      const dbUsers = await prisma.user.findMany({
        include: {
          influencerProfile: true,
          orders: true,
        },
      });

      const members = await prisma.member.findMany();

      return dbUsers.map((user) => {
        const isSuspended = user.isSuspended;
        let role = 'Buyer';
        if (user.email.endsWith('@myseller.com') || user.email.endsWith('@myseller.store')) {
          role = 'Staff';
        } else if (user.influencerProfile) {
          role = 'Influencer';
        } else if (members.some((m) => m.userId === user.id)) {
          role = 'Seller';
        }

        const isSuspended = suspendedIds.includes(user.id);
        const totalOrders = user.orders.length;
        const lifetimeSpent = user.orders.reduce((sum, order) => sum + Number(order.totalAmount), 0);

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role,
          joinedDate: new Date(user.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric',
          }),
          status: isSuspended ? 'suspended' : 'active',
          totalOrders,
          lifetimeSpent,
        };
      });
    } catch (err: any) {
      throw new BadRequestException(`Failed to retrieve users: ${err.message}`);
    }
  }

  @Get('users/:id')
  async getUserDetail(@Param('id') id: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { id },
        include: {
          influencerProfile: true,
          orders: {
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
          wallet: true,
        },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const members = await prisma.member.findMany();
      const isSuspended = user.isSuspended;

      let role = 'Buyer';
      if (user.email.endsWith('@myseller.com') || user.email.endsWith('@myseller.store')) {
        role = 'Staff';
      } else if (user.influencerProfile) {
        role = 'Influencer';
      } else if (members.some((m) => m.userId === user.id)) {
        role = 'Seller';
      }

      const totalOrdersCount = await prisma.order.count({ where: { userId: id } });
      const aggregateResult = await prisma.order.aggregate({
        where: { userId: id },
        _sum: {
          totalAmount: true,
        },
      });
      const lifetimeSpent = Number(aggregateResult._sum.totalAmount || 0);

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.mpesaNumber || 'N/A',
        role,
        joinedDate: new Date(user.createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: '2-digit',
          year: 'numeric',
        }),
        status: isSuspended ? 'suspended' : 'active',
        totalOrders: totalOrdersCount,
        lifetimeSpent,
        walletBalance: Number(user.wallet?.balance || 0),
        recentOrders: user.orders.map((o) => ({
          id: o.id,
          totalAmount: Number(o.totalAmount),
          orderStatus: o.orderStatus,
          createdAt: o.createdAt,
        })),
      };
    } catch (err: any) {
      if (err instanceof NotFoundException) throw err;
      throw new BadRequestException(`Failed to retrieve user profile: ${err.message}`);
    }
  }

  @Post('users/:id/toggle-status')
  async toggleUserStatus(@Param('id') id: string) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isSuspended = !user.isSuspended;
    await prisma.user.update({
      where: { id },
      data: { isSuspended }
    });

    return { success: true, status: isSuspended ? 'suspended' : 'active' };
  }

  @Get('shops')
  async getShops() {
    try {
      const shops = await prisma.organization.findMany({
        include: {
          members: {
            where: { role: 'owner' },
          },
        },
      });

      const memberUserIds = shops.map((s) => s.members[0]?.userId).filter(Boolean);
      const owners = await prisma.user.findMany({
        where: { id: { in: memberUserIds } },
      });

      return shops.map((shop) => {
        const ownerUserId = shop.members[0]?.userId;
        const ownerUser = owners.find((o) => o.id === ownerUserId);
        
        let verified = false;
        if (shop.metadata) {
          try {
            const meta = JSON.parse(shop.metadata);
            verified = meta.verified === true || meta.verified === 'true';
          } catch {}
        }

        return {
          id: shop.id,
          name: shop.name,
          slug: shop.slug,
          ownerName: ownerUser ? ownerUser.name : 'Unknown Owner',
          ownerEmail: ownerUser ? ownerUser.email : 'N/A',
          createdDate: new Date(shop.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric',
          }),
          status: verified ? 'verified' : 'pending',
        };
      });
    } catch (err: any) {
      throw new BadRequestException(`Failed to retrieve shops: ${err.message}`);
    }
  }

  @Post('shops/:id/toggle-verify')
  async toggleShopVerify(@Param('id') id: string) {
    const shop = await prisma.organization.findUnique({ where: { id } });
    if (!shop) {
      throw new NotFoundException('Organization not found');
    }

    let metaObj: any = {};
    if (shop.metadata) {
      try {
        metaObj = JSON.parse(shop.metadata);
      } catch {}
    }

    const currentVerified = metaObj.verified === true || metaObj.verified === 'true';
    metaObj.verified = !currentVerified;

    const updated = await prisma.organization.update({
      where: { id },
      data: {
        metadata: JSON.stringify(metaObj),
      },
    });

    return { success: true, status: !currentVerified ? 'verified' : 'pending' };
  }
}
