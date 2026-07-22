import { Controller, Get, Post, Body, Param, Query, BadRequestException, NotFoundException, Inject, UseGuards, Req, ForbiddenException } from '@nestjs/common';
import { prisma } from '../../auth';
import * as fs from 'fs';
import * as path from 'path';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AuthGuard } from '../../guards/auth.guard';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

async function verifyOrgMembership(orgId: string, user: any, requiredRoles?: string[]) {
  if (!user) {
    throw new ForbiddenException('Access denied. Authentication required.');
  }
  if (user.role === 'admin') return true;

  const membership = await prisma.member.findFirst({
    where: { organizationId: orgId, userId: user.id }
  });

  if (!membership) {
    throw new ForbiddenException('Access denied. You are not a member of this store organization.');
  }

  if (requiredRoles && requiredRoles.length > 0) {
    const mRole = (membership.role || '').toLowerCase();
    const hasRole = requiredRoles.some(r => r.toLowerCase() === mRole || mRole === 'owner');
    if (!hasRole) {
      throw new ForbiddenException(`Access denied. Member role [${requiredRoles.join(', ')}] required.`);
    }
  }

  return membership;
}

@Controller('api/organizations')
@UseGuards(AuthGuard)
export class OrgsController {

  constructor(
    @Inject(RealtimeGateway) private readonly realtimeGateway: RealtimeGateway
  ) {}

  @Get('check-slug/:slug')
  async checkSlug(@Param('slug') slug: string) {
    if (!slug) {
      throw new BadRequestException('Slug is required');
    }
    try {
      const org = await prisma.organization.findUnique({
        where: { slug: slug.toLowerCase() }
      });
      return { available: !org };
    } catch (err) {
      console.error('Slug check error:', err);
      throw new BadRequestException('Internal server error');
    }
  }

  @Get('details/:orgId')
  async getDetails(@Param('orgId') orgId: string) {
    if (!orgId) {
      throw new BadRequestException('Organization ID is required');
    }
    try {
      let org = await prisma.organization.findUnique({
        where: { id: orgId },
        include: {
          members: true
        }
      });

      if (!org) {
        org = await prisma.organization.findUnique({
          where: { slug: orgId.toLowerCase() },
          include: {
            members: true
          }
        });
      }

      if (!org) {
        throw new NotFoundException('Organization not found');
      }

      // Parse metadata safely to extract viewsCount
      let viewsCount = 0;
      let parsedMetadata: any = {};
      if (org.metadata) {
        try {
          parsedMetadata = typeof org.metadata === 'string' ? JSON.parse(org.metadata) : org.metadata;
          viewsCount = Number(parsedMetadata.viewsCount) || 0;
        } catch {
          parsedMetadata = { bio: org.metadata, viewsCount: 0 };
          viewsCount = 0;
        }
      }

      // Find the owner of the organization
      const ownerMember = org.members.find(m => m.role === 'owner');
      let ownerUser = null;
      if (ownerMember) {
        ownerUser = await prisma.user.findUnique({
          where: { id: ownerMember.userId },
          select: { name: true, email: true }
        });
      }

      const [productCount, reviewCount, avgRatingAggregate, itemsSoldAggregate] = await Promise.all([
        prisma.product.count({
          where: { organizationId: org.id }
        }),
        prisma.review.count({
          where: { product: { organizationId: org.id } }
        }),
        prisma.review.aggregate({
          _avg: { rating: true },
          where: { product: { organizationId: org.id } }
        }),
        prisma.orderItem.aggregate({
          _sum: { quantity: true },
          where: { product: { organizationId: org.id } }
        })
      ]);

      const avgRating = avgRatingAggregate._avg.rating ? parseFloat(avgRatingAggregate._avg.rating.toFixed(2)) : 5.0;
      const itemsSold = itemsSoldAggregate._sum.quantity || 0;

      let kycStatus = 'unverified';
      let rejectReason = null;
      let rejectNotes = null;

      const latestKyc = await prisma.kycRequest.findFirst({
        where: { organizationId: org.id },
        orderBy: { submittedAt: 'desc' },
      });

      if (latestKyc) {
        kycStatus = latestKyc.status;
        rejectReason = latestKyc.rejectReason;
        rejectNotes = latestKyc.rejectNotes;
      } else if (org.metadata) {
        try {
          const meta = JSON.parse(org.metadata);
          if (meta.verificationState) {
            kycStatus = meta.verificationState;
            rejectReason = meta.rejectReason || null;
            rejectNotes = meta.rejectNotes || null;
          } else if (meta.verified === true || meta.verified === 'true') {
            kycStatus = 'verified';
          }
        } catch {}
      }


      return {
        id: org.id,
        name: org.name,
        slug: org.slug,
        logo: org.logo,
        createdAt: org.createdAt,
        metadata: org.metadata,
        productCount,
        reviewCount,
        avgRating,
        itemsSold,
        verificationState: kycStatus,
        rejectReason,
        rejectNotes,
        owner: ownerUser ? {
          name: ownerUser.name,
          email: ownerUser.email
        } : null
      };
    } catch (err: any) {
      console.error('Fetch organization details error:', err);
      if (err instanceof NotFoundException) throw err;
      throw new BadRequestException('Internal server error');
    }
  }

  @Post('details/:orgId/view')
  async recordShopView(@Param('orgId') orgId: string) {
    if (!orgId) {
      throw new BadRequestException('Organization ID is required');
    }
    try {
      let org = await prisma.organization.findUnique({
        where: { id: orgId }
      });
      if (!org) {
        org = await prisma.organization.findFirst({
          where: { slug: orgId.toLowerCase() }
        });
      }
      if (!org) {
        throw new NotFoundException('Organization not found');
      }

      let parsedMetadata: any = {};
      if (org.metadata) {
        try {
          parsedMetadata = typeof org.metadata === 'string' ? JSON.parse(org.metadata) : org.metadata;
        } catch {
          parsedMetadata = { bio: org.metadata };
        }
      }

      const newViewsCount = (Number(parsedMetadata.viewsCount) || 0) + 1;
      parsedMetadata.viewsCount = newViewsCount;

      await prisma.organization.update({
        where: { id: org.id },
        data: { metadata: JSON.stringify(parsedMetadata) }
      });

      return { success: true, viewsCount: newViewsCount };
    } catch (err: any) {
      console.error('Failed to record shop view:', err);
      return { success: false, error: err.message };
    }
  }

  @Get('details/:orgId/reviews')
  async getOrgReviews(
    @Param('orgId') orgId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    if (!orgId) {
      throw new BadRequestException('Organization ID is required');
    }
    try {
      let org = await prisma.organization.findUnique({
        where: { id: orgId }
      });
      if (!org) {
        org = await prisma.organization.findUnique({
          where: { slug: orgId.toLowerCase() }
        });
      }
      if (!org) {
        throw new NotFoundException('Organization not found');
      }

      const totalReviews = await prisma.review.count({
        where: {
          product: {
            organizationId: org.id
          }
        }
      });

      const hasPagination = !!(page || limit);
      let skip = undefined;
      let take = undefined;
      if (hasPagination) {
        const pageNum = page ? parseInt(page, 10) : 1;
        const limitNum = limit ? parseInt(limit, 10) : 10;
        skip = (pageNum - 1) * limitNum;
        take = limitNum;
      }

      let reviews = await prisma.review.findMany({
        where: {
          product: {
            organizationId: org.id
          }
        },
        include: {
          product: {
            select: {
              id: true,
              title: true,
              sku: true,
              media: true
            }
          },
          user: {
            select: {
              name: true,
              email: true
            }
          },
          notes: {
            include: {
              user: {
                select: { name: true }
              }
            },
            orderBy: {
              createdAt: 'asc'
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      });

      const formatTimeAgo = (date: Date): string => {
        const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
        let interval = Math.floor(seconds / 31536000);
        if (interval >= 1) return interval + 'y ago';
        interval = Math.floor(seconds / 2592000);
        if (interval >= 1) return interval + 'mo ago';
        interval = Math.floor(seconds / 86400);
        if (interval >= 1) return interval + 'd ago';
        interval = Math.floor(seconds / 3600);
        if (interval >= 1) return interval + 'h ago';
        interval = Math.floor(seconds / 60);
        if (interval >= 1) return interval + 'm ago';
        return 'just now';
      };

      const enriched = [];
      for (const r of reviews) {
        // Query user's orders to calculate customer intel
        const userOrders = await prisma.order.findMany({
          where: { userId: r.userId },
          include: {
            items: {
              include: {
                product: true
              }
            }
          }
        });

        const ordersCount = userOrders.length;
        const ltv = userOrders.reduce((sum, o) => sum + Number(o.totalAmount), 0);
        const customerStatus = ordersCount >= 5 ? 'VIP Member' : ordersCount >= 3 ? 'Top 10%' : 'New Customer';

        // Find the associated order for the product being reviewed
        const associatedOrder = userOrders.find(o => o.items.some(item => item.productId === r.productId));
        const purchasedDate = associatedOrder 
          ? associatedOrder.createdAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
          : 'N/A';
        const orderNumber = associatedOrder ? `#ORD-${associatedOrder.id.substring(0, 6).toUpperCase()}` : '#ORD-GUEST';
        const orderId = associatedOrder ? associatedOrder.id : null;
        const isRefunded = associatedOrder ? (associatedOrder.paymentStatus === 'refunded') : false;

        enriched.push({
          id: r.id,
          product: r.product,
          author: r.user?.name || 'Anonymous User',
          userName: r.user?.name || 'Anonymous User',
          email: r.user?.email || 'anonymous@example.com',
          timeAgo: formatTimeAgo(r.createdAt),
          createdAt: r.createdAt,
          rating: r.rating,
          title: r.comment.split('\n')[0].substring(0, 40) || 'Review Title',
          content: r.comment,
          comment: r.comment,
          status: r.status || 'requires_reply',
          flaggedReason: r.flaggedReason,
          ordersCount,
          ltv,
          customerStatus,
          productName: r.product?.title || 'Unknown Product',
          productSku: r.product?.sku || 'N/A',
          purchasedDate,
          orderNumber,
          orderId,
          isRefunded,
          image: r.imageUrl || undefined,
          logoInitial: r.user?.name ? r.user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U',
          replyComment: r.replyComment,
          replyCreatedAt: r.replyCreatedAt,
          notes: r.notes.map(n => ({
            id: n.id,
            content: n.content,
            createdAt: n.createdAt,
            authorName: n.user?.name || 'Staff'
          }))
        });
      }
      if (hasPagination) {
        const pageNum = page ? parseInt(page, 10) : 1;
        const limitNum = limit ? parseInt(limit, 10) : 10;
        return {
          items: enriched,
          total: totalReviews,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(totalReviews / limitNum)
        };
      }
      return enriched;
    } catch (err: any) {
      console.error('Fetch organization reviews error:', err);
      return [];
    }
  }


  @Post('details/:orgId/kyc')
  async submitKyc(
    @Param('orgId') orgId: string,
    @Body() body: any,
    @Req() req: any
  ) {
    if (!orgId) {
      throw new BadRequestException('Organization ID is required');
    }
    await verifyOrgMembership(orgId, req.user, ['owner', 'admin']);

    const org = await prisma.organization.findUnique({
      where: { id: orgId }
    });


    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    const {
      entityType,
      legalName,
      nationalId,
      kraPin,
      ownerName,
      ownerId,
      ownerPhone,
      ownerEmail,
      companyName,
      companyRegNo,
      companyKraPin,
      kraPinFile,
      idFrontFile,
      idBackFile,
      companyKraPinFile,
      certIncorpFile,
      cr12File,
    } = body;

    if (!entityType || (entityType !== 'individual' && entityType !== 'company')) {
      throw new BadRequestException('Invalid legal entity type');
    }

    // 1. Prevent duplicate pending applications
    const pending = await prisma.kycRequest.findFirst({
      where: { organizationId: orgId, status: 'pending' }
    });
    if (pending) {
      throw new BadRequestException('You already have a pending compliance review.');
    }

    // 2. Prevent submission if already verified
    const verified = await prisma.kycRequest.findFirst({
      where: { organizationId: orgId, status: 'verified' }
    });
    if (verified) {
      throw new BadRequestException('This store is already verified. No further action needed.');
    }

    if (entityType === 'individual') {
      if (!legalName || legalName.trim().length < 3) {
        throw new BadRequestException('Full legal name is required (minimum 3 characters)');
      }
      if (!nationalId || !/^\d{7,10}$/.test(nationalId)) {
        throw new BadRequestException('Valid National ID number is required (7-10 digits)');
      }
      if (!kraPin || !/^[a-zA-Z]\d{9}[a-zA-Z]$/.test(kraPin)) {
        throw new BadRequestException('Valid KRA PIN is required (e.g. A001234567Z)');
      }
      if (!kraPinFile) {
        throw new BadRequestException('KRA PIN Certificate file is required');
      }
      if (!idFrontFile || !idBackFile) {
        throw new BadRequestException('Both ID front and back uploads are required');
      }
    }

    if (entityType === 'company') {
      if (!ownerName || ownerName.trim().length < 3) {
        throw new BadRequestException('Owner legal name is required');
      }
      if (!ownerId || !/^\d{7,10}$/.test(ownerId)) {
        throw new BadRequestException('Valid Owner National ID is required');
      }
      if (!ownerPhone || ownerPhone.trim().length < 9) {
        throw new BadRequestException('Owner contact phone is required');
      }
      if (!ownerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) {
        throw new BadRequestException('Valid Owner email is required');
      }
      if (!companyName || companyName.trim().length < 3) {
        throw new BadRequestException('Registered company name is required');
      }
      if (!companyRegNo || companyRegNo.trim().length < 3) {
        throw new BadRequestException('Company registration number is required');
      }
      if (!companyKraPin || !/^[a-zA-Z]\d{9}[a-zA-Z]$/.test(companyKraPin)) {
        throw new BadRequestException('Valid Company KRA PIN is required');
      }
      if (!companyKraPinFile) {
        throw new BadRequestException('Company KRA PIN Certificate is required');
      }
      if (!certIncorpFile) {
        throw new BadRequestException('Certificate of Incorporation is required');
      }
      if (!cr12File) {
        throw new BadRequestException('CR12 document is required');
      }
    }

    const files = entityType === 'individual'
      ? [kraPinFile, idFrontFile, idBackFile].filter(Boolean)
      : [companyKraPinFile, certIncorpFile, cr12File].filter(Boolean);

    // 3. Create a new KycRequest record
    const newKyc = await prisma.kycRequest.create({
      data: {
        organizationId: org.id,
        status: 'pending',
        entityType,
        legalName: entityType === 'individual' ? legalName : null,
        nationalId: entityType === 'individual' ? nationalId : ownerId,
        kraPin: entityType === 'individual' ? kraPin : companyKraPin,
        ownerName: entityType === 'company' ? ownerName : null,
        ownerId: entityType === 'company' ? ownerId : null,
        ownerPhone: entityType === 'company' ? ownerPhone : null,
        ownerEmail: entityType === 'company' ? ownerEmail : null,
        companyName: entityType === 'company' ? companyName : null,
        companyRegNo: entityType === 'company' ? companyRegNo : null,
        files
      }
    });

    // 4. Update parent Organization metadata for backward compatibility
    let metaObj: any = {};
    if (org.metadata) {
      try {
        metaObj = JSON.parse(org.metadata);
      } catch {}
    }
    metaObj.verified = false;
    metaObj.verificationState = 'pending';
    metaObj.rejectReason = null;
    metaObj.rejectNotes = null;
    metaObj.kycDetails = {
      entityType,
      legalName,
      nationalId,
      kraPin,
      ownerName,
      ownerId,
      ownerPhone,
      ownerEmail,
      companyName,
      companyRegNo,
      companyKraPin,
      kraPinFile,
      idFrontFile,
      idBackFile,
      companyKraPinFile,
      certIncorpFile,
      cr12File,
      submittedAt: newKyc.submittedAt.toISOString(),
    };

    await prisma.organization.update({
      where: { id: org.id },
      data: {
        metadata: JSON.stringify(metaObj)
      }
    });

    // 5. Emit websocket notification to moderators room
    try {
      this.realtimeGateway.server.to('moderators').emit('kyc:submitted', {
        id: newKyc.id,
        orgName: org.name,
        submittedAt: newKyc.submittedAt
      });
    } catch (e) {
      console.error('Failed to emit kyc:submitted WS notification:', e);
    }

    return { success: true, status: 'pending', kycId: newKyc.id };
  }

  @Get('details/:orgId/kyc/history')
  async getKycHistory(@Param('orgId') orgId: string, @Req() req: any) {
    if (!orgId) {
      throw new BadRequestException('Organization ID is required');
    }
    await verifyOrgMembership(orgId, req.user);
    try {
      const history = await prisma.kycRequest.findMany({
        where: { organizationId: orgId },
        orderBy: { submittedAt: 'desc' },
      });
      return history.map(req => ({
        id: req.id,
        status: req.status,
        entityType: req.entityType,
        submittedAt: req.submittedAt,
        resolvedAt: req.resolvedAt,
        rejectReason: req.rejectReason,
        rejectNotes: req.rejectNotes,
      }));
    } catch (err: any) {
      console.error('Fetch KYC history error:', err);
      throw new BadRequestException('Failed to retrieve compliance history');
    }
  }

  @Get('details/:orgId/audit-logs')
  async getAuditLogs(@Param('orgId') orgId: string, @Req() req: any) {
    if (!orgId) {
      throw new BadRequestException('Organization ID is required');
    }
    await verifyOrgMembership(orgId, req.user);

    try {
      const members = await prisma.member.findMany({
        where: { organizationId: orgId },
        select: { userId: true }
      });
      const userIds = members.map(m => m.userId);

      const personalAccountKeywords = [
        'Logged in',
        'login',
        'passkey',
        'biometric',
        'MFA security code',
        'Two-Factor',
        'Account created',
        'Password updated',
        '2FA'
      ];

      const logs = await prisma.activityLog.findMany({
        where: {
          userId: { in: userIds },
          NOT: {
            OR: personalAccountKeywords.map(kw => ({
              title: { contains: kw, mode: 'insensitive' }
            }))
          }
        },
        include: {
          user: {
            select: {
              name: true,
              email: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: 100
      });
      return logs;
    } catch (err: any) {
      console.error('Fetch audit logs error:', err);
      throw new BadRequestException('Failed to retrieve audit logs');
    }
  }

  @Post('details/:orgId/plan')
  async updatePlan(@Param('orgId') orgId: string, @Body() body: { plan: string }) {
    if (!orgId) {
      throw new BadRequestException('Organization ID is required');
    }
    const { plan } = body;
    if (!['starter', 'growth', 'scale'].includes(plan?.toLowerCase())) {
      throw new BadRequestException('Invalid plan specified');
    }

    try {
      const org = await prisma.organization.findUnique({
        where: { id: orgId }
      });
      if (!org) {
        throw new NotFoundException('Organization not found');
      }

      let parsedMetadata: any = {};
      if (org.metadata) {
        try {
          parsedMetadata = JSON.parse(org.metadata);
        } catch {
          parsedMetadata = { bio: org.metadata };
        }
      }
      parsedMetadata.plan = plan.toLowerCase();

      const memberCount = await prisma.member.count({
        where: { organizationId: orgId }
      });
      const pendingInviteCount = await prisma.invitation.count({
        where: { organizationId: orgId, status: 'pending' }
      });
      const totalMembers = memberCount + pendingInviteCount;

      let limit = 1;
      if (parsedMetadata.plan === 'growth') limit = 5;
      else if (parsedMetadata.plan === 'scale') limit = 15;

      if (totalMembers > limit) {
        throw new BadRequestException(`Cannot switch to ${plan} plan. Your organization currently has ${totalMembers} members (including pending invitations), but the ${plan} plan only allows up to ${limit}. Please remove teammates before downgrading.`);
      }

      const updated = await prisma.organization.update({
        where: { id: org.id },
        data: { metadata: JSON.stringify(parsedMetadata) }
      });

      return { success: true, plan: parsedMetadata.plan, organization: updated };
    } catch (err: any) {
      if (err instanceof BadRequestException || err instanceof NotFoundException) {
        throw err;
      }
      console.error('Update plan error:', err);
      throw new BadRequestException('Failed to update subscription plan');
    }
  }

  @Post('details/:orgId/plan-intent')
  async createPlanIntent(
    @Param('orgId') orgId: string,
    @Body() body: { plan: string; billingCycle: 'monthly' | 'annual' }
  ) {
    if (!orgId) {
      throw new BadRequestException('Organization ID is required');
    }
    const { plan, billingCycle } = body;
    const planLower = plan?.toLowerCase();
    if (!['growth', 'scale'].includes(planLower)) {
      throw new BadRequestException('Invalid paid plan specified');
    }

    let amount = 0; // KES amount
    if (planLower === 'growth') {
      amount = billingCycle === 'annual' ? 720 * 12 : 900;
    } else if (planLower === 'scale') {
      amount = billingCycle === 'annual' ? 2396 * 12 : 2995;
    }

    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: amount * 100, // Stripe expects cents
        currency: 'kes',
        metadata: {
          orgId,
          plan: planLower,
          billingCycle
        }
      });

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id
      };
    } catch (err: any) {
      console.error('Plan payment intent error:', err);
      throw new BadRequestException(err.message || 'Failed to initialize payment intent');
    }
  }

  @Post('details/:orgId/confirm-plan-payment')
  async confirmPlanPayment(
    @Param('orgId') orgId: string,
    @Body() body: { paymentIntentId: string; plan: string; billingCycle: 'monthly' | 'annual' }
  ) {
    if (!orgId) {
      throw new BadRequestException('Organization ID is required');
    }
    const { paymentIntentId, plan, billingCycle } = body;
    const planLower = plan?.toLowerCase();

    try {
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      if (paymentIntent.status !== 'succeeded') {
        throw new BadRequestException(`Payment not completed. Status: ${paymentIntent.status}`);
      }

      // Update Org metadata
      const org = await prisma.organization.findUnique({
        where: { id: orgId }
      });
      if (!org) {
        throw new NotFoundException('Organization not found');
      }

      let parsedMetadata: any = {};
      if (org.metadata) {
        try {
          parsedMetadata = JSON.parse(org.metadata);
        } catch {
          parsedMetadata = { bio: org.metadata };
        }
      }
      parsedMetadata.plan = planLower;
      parsedMetadata.billingCycle = billingCycle;

      const updated = await prisma.organization.update({
        where: { id: org.id },
        data: { metadata: JSON.stringify(parsedMetadata) }
      });

      // Record Audit Log
      try {
        await prisma.auditLog.create({
          data: {
            id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            organizationId: orgId,
            userId: paymentIntent.metadata.userId || 'system',
            action: 'ORG_UPGRADE',
            details: `Upgraded to ${planLower.toUpperCase()} plan (${billingCycle}) via Stripe. PaymentIntent: ${paymentIntentId}`,
            ipAddress: '127.0.0.1',
            userAgent: 'Stripe Integration'
          }
        });
      } catch (errAudit) {
        console.warn('Failed to write audit log for upgrade:', errAudit);
      }

      return { success: true, plan: planLower, organization: updated };
    } catch (err: any) {
      if (err instanceof BadRequestException || err instanceof NotFoundException) {
        throw err;
      }
      console.error('Confirm plan payment error:', err);
      throw new BadRequestException(err.message || 'Failed to confirm plan payment');
    }
  }
}

