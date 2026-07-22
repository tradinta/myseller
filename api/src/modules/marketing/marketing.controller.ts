import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Query,
  Param,
  Header,
  BadRequestException,
  NotFoundException,
  Inject,
} from '@nestjs/common';
import { prisma } from '../../auth';
import { NotificationsService } from '../notifications/notifications.service';

@Controller('api/marketing')
export class MarketingController {
  constructor(
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService
  ) {}

  // ----------------------------------------------------
  // PROMOTIONS & INFLUENCER CODES
  // ----------------------------------------------------


  @Get('promotions')
  async getPromotions(@Query('orgId') orgId: string) {
    if (!orgId) {
      throw new BadRequestException('orgId query parameter is required.');
    }

    const promotions = await prisma.promotion.findMany({
      where: { organizationId: orgId },
      include: {
        influencer: {
          include: {
            user: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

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

  @Post('promotions')
  async createPromotion(@Body() body: any) {
    const {
      organizationId,
      influencerUsername,
      code,
      type,
      discountType,
      discountValue,
      payoutType,
      payoutValue,
      scope,
      scopeProductIds,
      maxUses,
      startDate,
      endDate,
    } = body;

    if (!organizationId || !code || !type) {
      throw new BadRequestException('organizationId, code, and type are required.');
    }

    let influencerId: string | null = null;
    if (influencerUsername) {
      const cleaned = influencerUsername.trim().toLowerCase().replace('@', '');
      const profile = await prisma.influencerProfile.findUnique({
        where: { username: cleaned },
      });
      if (!profile) {
        throw new NotFoundException(`Influencer @${cleaned} not found.`);
      }
      influencerId = profile.id;
    }

    try {
      const promotion = await prisma.promotion.create({
        data: {
          organizationId,
          influencerId,
          code: code.trim().toUpperCase(),
          type,
          discountType: discountType || 'PERCENTAGE',
          discountValue: Number(discountValue || 0),
          payoutType: payoutType || 'FLAT',
          payoutValue: Number(payoutValue || 0),
          scope: scope || 'ALL',
          scopeProductIds: scopeProductIds || [],
          maxUses: Number(maxUses || 0),
          startDate: startDate ? new Date(startDate) : new Date(),
          endDate: endDate ? new Date(endDate) : null,
          status: 'ACTIVE',
        },
      });

      return { success: true, promotion };
    } catch (err: any) {
      if (err.code === 'P2002') {
        throw new BadRequestException('A promotion with this code name already exists.');
      }
      throw new BadRequestException(`Failed to create promotion: ${err.message}`);
    }
  }

  @Get('influencers/search')
  async searchInfluencers(@Query('username') username?: string, @Query('q') q?: string) {
    const searchVal = username || q || '';
    const query = searchVal.trim().toLowerCase().replace('@', '');
    
    return prisma.influencerProfile.findMany({
      where: {
        username: {
          contains: query,
          mode: 'insensitive',
        },
      },
      take: 15,
      select: {
        id: true,
        username: true,
        bio: true,
        user: {
          select: {
            name: true,
            image: true,
          },
        },
      },
    });
  }

  @Post('invites')
  async sendInvite(@Body() body: any) {
    const {
      organizationId,
      influencerUsername,
      codeName,
      discountType,
      discountValue,
      payoutType,
      payoutValue,
      scope,
      scopeProductIds,
    } = body;

    if (!organizationId || !influencerUsername || !codeName) {
      throw new BadRequestException('organizationId, influencerUsername, and codeName are required.');
    }

    const cleaned = influencerUsername.trim().toLowerCase().replace('@', '');
    const profile = await prisma.influencerProfile.findUnique({
      where: { username: cleaned },
    });

    if (!profile) {
      throw new NotFoundException(`Influencer @${cleaned} not found.`);
    }

    try {
      const invite = await prisma.influencerInvite.create({
        data: {
          organizationId,
          influencerId: profile.id,
          codeName: codeName.trim().toUpperCase(),
          discountType: discountType || 'PERCENTAGE',
          discountValue: Number(discountValue || 0),
          payoutType: payoutType || 'FLAT',
          payoutValue: Number(payoutValue || 0),
          scope: scope || 'ALL',
          scopeProductIds: scopeProductIds || [],
          status: 'PENDING',
        },
      });

      try {
        const org = await prisma.organization.findUnique({
          where: { id: organizationId }
        });
        if (org && profile.userId) {
          await this.notificationsService.createNotification({
            userId: profile.userId,
            title: `New Campaign Invite`,
            body: `${org.name} has invited you to collaborate with discount code: ${codeName.toUpperCase()}`,
            type: 'invite_receive',
            actionUrl: `/profile/influencer`,
            actionLabel: `View Invite`,
            metadata: { inviteId: invite.id, organizationId, orgName: org.name, codeName }
          });
        }
      } catch (errNotif: any) {
        console.error('Failed to send campaign invite notification:', errNotif.message);
      }

      return { success: true, invite };
    } catch (err: any) {
      throw new BadRequestException(`Failed to send invitation: ${err.message}`);
    }
  }

  @Post('promotions/:id/void')
  async voidPromotion(@Param('id') id: string) {
    const promotion = await prisma.promotion.findUnique({
      where: { id },
    });

    if (!promotion) {
      throw new NotFoundException('Promotion not found.');
    }

    const updated = await prisma.promotion.update({
      where: { id },
      data: {
        status: 'EXPIRED',
        endDate: new Date(),
      },
    });

    return { success: true, promotion: updated };
  }

  @Post('promotions/:id/toggle-status')
  async toggleStatus(@Param('id') id: string) {
    const promotion = await prisma.promotion.findUnique({
      where: { id },
    });

    if (!promotion) {
      throw new NotFoundException('Promotion not found.');
    }

    const nextStatus = promotion.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';

    const updated = await prisma.promotion.update({
      where: { id },
      data: {
        status: nextStatus,
      },
    });

    return { success: true, promotion: updated };
  }

  // ----------------------------------------------------
  // GLOBAL SPECIAL SALES & CAMPAIGNS (KILIMALL STYLE)
  // ----------------------------------------------------

  @Get('global-campaigns')
  @Header('Cache-Control', 'public, max-age=300, stale-while-revalidate=600')
  async getGlobalCampaigns(@Query('orgId') orgId?: string) {

    let campaigns = await prisma.globalCampaign.findMany({
      include: {
        enrollments: {
          include: {
            products: true,
            organization: {
              select: { id: true, name: true, logo: true, slug: true }
            }
          }
        },
        _count: {
          select: { enrollments: true, products: true }
        }
      },
      orderBy: { createdAt: 'desc' },
    });

    if (campaigns.length === 0) {
      const defaultCampaigns = [
        {
          slug: 'back-to-school-26',
          name: "Back to School '26",
          description: "Essential school supplies, uniforms, electronics & backpacks for the upcoming semester.",
          startDate: new Date('2026-08-01T00:00:00Z'),
          endDate: new Date('2026-09-15T23:59:59Z'),
          reqMerchantDiscount: 15.00,
          recruitType: 'OPEN',
          status: 'RECRUITING' as const,
        },
        {
          slug: 'black-friday-2026',
          name: "Black Friday Mega Sale 2026",
          description: "The biggest platform-wide shopping festival of the year with crazy price slashes.",
          startDate: new Date('2026-11-20T00:00:00Z'),
          endDate: new Date('2026-11-30T23:59:59Z'),
          reqMerchantDiscount: 20.00,
          recruitType: 'OPEN',
          status: 'RECRUITING' as const,
        },
        {
          slug: 'flash-sale-daily',
          name: "Lab Archives Flash Sale",
          description: "Limited allocation daily deals with up to 30% merchant discounts.",
          startDate: new Date(),
          endDate: new Date(Date.now() + 86400000 * 30),
          reqMerchantDiscount: 10.00,
          recruitType: 'OPEN',
          status: 'LIVE' as const,
        }
      ];

      for (const c of defaultCampaigns) {
        await prisma.globalCampaign.create({ data: c });
      }

      campaigns = await prisma.globalCampaign.findMany({
        include: {
          enrollments: {
            include: {
              products: true,
              organization: {
                select: { id: true, name: true, logo: true, slug: true }
              }
            }
          },
          _count: {
            select: { enrollments: true, products: true }
          }
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    return campaigns.map(c => {
      const isEnrolled = orgId ? c.enrollments.some(e => e.organizationId === orgId) : false;
      const enrolledOrgData = orgId ? c.enrollments.find(e => e.organizationId === orgId) : null;

      const formattedStart = c.startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const formattedEnd = c.endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      return {
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        bannerUrl: c.bannerUrl,
        startDate: formattedStart,
        endDate: formattedEnd,
        rawStartDate: c.startDate,
        rawEndDate: c.endDate,
        reqCondition: `${Number(c.reqMerchantDiscount)}% Merchant Disc.`,
        subCondition: `Merchant Funded`,
        reqMerchantDiscount: Number(c.reqMerchantDiscount),
        recruitType: c.recruitType.toLowerCase(),
        enrollmentCurrent: c._count.enrollments,
        enrollmentMax: c.enrollmentMax,
        status: c.status.toLowerCase(),
        isEnrolled,
        enrolledProducts: enrolledOrgData ? enrolledOrgData.products : [],
      };
    });
  }

  @Post('global-campaigns')
  async createGlobalCampaign(@Body() body: any) {
    const { name, startDate, endDate, reqCondition, minDiscountValue, recruitType, enrollmentMax, description, bannerUrl } = body;
    if (!name) {
      throw new BadRequestException('Campaign name is required');
    }

    const discountVal = Number(minDiscountValue || reqCondition?.replace(/[^0-9.]/g, '') || 15);
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now();

    const campaign = await prisma.globalCampaign.create({
      data: {
        slug,
        name,
        description: description || null,
        bannerUrl: bannerUrl || null,
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: endDate ? new Date(endDate) : new Date(Date.now() + 86400000 * 14),
        reqMerchantDiscount: discountVal,
        recruitType: (recruitType || 'OPEN').toUpperCase(),
        enrollmentMax: enrollmentMax ? Number(enrollmentMax) : null,
        status: 'RECRUITING',
      },
    });

    const formattedStart = campaign.startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const formattedEnd = campaign.endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    return {
      success: true,
      campaign: {
        id: campaign.id,
        slug: campaign.slug,
        name: campaign.name,
        startDate: formattedStart,
        endDate: formattedEnd,
        reqCondition: `${Number(campaign.reqMerchantDiscount)}% Merchant Disc.`,
        subCondition: 'Merchant Funded',
        recruitType: campaign.recruitType.toLowerCase(),
        enrollmentCurrent: 0,
        enrollmentMax: campaign.enrollmentMax,
        status: campaign.status.toLowerCase(),
      }
    };
  }

  @Post('global-campaigns/:id/toggle-status')
  async toggleCampaignStatus(@Param('id') id: string) {
    const campaign = await prisma.globalCampaign.findUnique({
      where: { id },
    });
    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    let nextStatus: 'DRAFT' | 'RECRUITING' | 'LIVE' | 'ENDED' = 'ENDED';
    if (campaign.status === 'ENDED') {
      nextStatus = 'RECRUITING';
    } else if (campaign.status === 'RECRUITING') {
      nextStatus = 'LIVE';
    } else if (campaign.status === 'LIVE') {
      nextStatus = 'ENDED';
    }

    const updated = await prisma.globalCampaign.update({
      where: { id },
      data: { status: nextStatus },
    });

    return { success: true, status: updated.status.toLowerCase() };
  }

  // SELLER OPT-IN / JOIN CAMPAIGN (WITH AUTOMATIC APPROVAL)
  @Post('global-campaigns/:id/join')
  async joinCampaign(@Param('id') campaignId: string, @Body() body: any) {
    const { organizationId, items } = body;
    if (!organizationId || !Array.isArray(items) || items.length === 0) {
      throw new BadRequestException('organizationId and array of items are required.');
    }

    const campaign = await prisma.globalCampaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) {
      throw new NotFoundException('Global campaign not found.');
    }

    const minRequiredDiscount = Number(campaign.reqMerchantDiscount);

    let enrollment = await prisma.campaignEnrollment.findUnique({
      where: {
        campaignId_organizationId: {
          campaignId,
          organizationId,
        },
      },
    });

    if (!enrollment) {
      enrollment = await prisma.campaignEnrollment.create({
        data: {
          campaignId,
          organizationId,
          status: 'APPROVED',
        },
      });
    }

    const submittedProducts = [];

    for (const item of items) {
      const { productId, campaignPrice, campaignStockCap } = item;
      const product = await prisma.product.findUnique({
        where: { id: productId },
      });

      if (!product) continue;

      const origPrice = Number(product.price);
      const campPrice = Number(campaignPrice);
      const discountPercent = ((origPrice - campPrice) / origPrice) * 100;

      if (discountPercent < minRequiredDiscount - 0.01) {
        throw new BadRequestException(
          `Product ${product.title} price (${campPrice}) offers ${discountPercent.toFixed(1)}% discount, which is below the minimum required ${minRequiredDiscount}% for this campaign.`
        );
      }

      const campaignProduct = await prisma.campaignProduct.upsert({
        where: {
          campaignId_productId: {
            campaignId,
            productId,
          },
        },
        update: {
          campaignPrice: campPrice,
          originalPrice: origPrice,
          discountPercent,
          campaignStockCap: campaignStockCap ? Number(campaignStockCap) : null,
          status: 'APPROVED',
        },
        create: {
          campaignId,
          enrollmentId: enrollment.id,
          productId,
          originalPrice: origPrice,
          campaignPrice: campPrice,
          discountPercent,
          campaignStockCap: campaignStockCap ? Number(campaignStockCap) : null,
          status: 'APPROVED',
        },
      });

      submittedProducts.push(campaignProduct);
    }

    return {
      success: true,
      message: `Successfully joined ${campaign.name} with ${submittedProducts.length} approved products.`,
      enrollment,
      products: submittedProducts,
    };
  }

  // GET DETAILED REAL CAMPAIGN ANALYTICS (NO MOCK DATA)
  @Get('global-campaigns/:id/analytics')
  async getCampaignAnalytics(@Param('id') campaignId: string) {
    const campaign = await prisma.globalCampaign.findUnique({
      where: { id: campaignId },
      include: {
        enrollments: {
          include: {
            organization: {
              select: { id: true, name: true, logo: true, slug: true }
            }
          }
        },
        campaignProducts: {
          include: {
            product: {
              select: { id: true, title: true, price: true, media: true, viewsCount: true, organization: { select: { name: true } } }
            }
          }
        }
      }
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found.');
    }

    const participatingSellers = campaign.enrollments.map(e => e.organization);
    const submittedProducts = campaign.campaignProducts.map(cp => ({
      id: cp.id,
      productId: cp.productId,
      title: cp.product.title,
      sellerName: cp.product.organization?.name || 'Merchant',
      originalPrice: Number(cp.originalPrice),
      campaignPrice: Number(cp.campaignPrice),
      discountPercent: Number(cp.discountPercent),
      soldCount: cp.soldCount,
      image: cp.product.media && cp.product.media.length > 0 ? cp.product.media[0] : null,
      viewsCount: cp.product.viewsCount || 0,
    }));

    const totalUnitsSold = submittedProducts.reduce((sum, p) => sum + p.soldCount, 0);
    const totalDiscountsGiven = submittedProducts.reduce((sum, p) => sum + ((p.originalPrice - p.campaignPrice) * p.soldCount), 0);
    const totalItemViews = submittedProducts.reduce((sum, p) => sum + p.viewsCount, 0);

    // Fetch order analytics attributed to this campaign
    const attributedPurchases = await prisma.purchaseAnalytics.findMany({
      where: {
        attributionSource: {
          contains: campaign.slug,
          mode: 'insensitive'
        }
      }
    });

    const totalRevenue = attributedPurchases.reduce((sum, p) => sum + Number(p.totalAmount), 0);

    // Overall platform order attribution origins breakdown
    const allAttributions = await prisma.purchaseAnalytics.groupBy({
      by: ['attributionSource'],
      _count: { id: true },
      _sum: { totalAmount: true }
    });

    const attributionBreakdown = allAttributions.map(a => ({
      source: a.attributionSource || 'direct_catalog',
      ordersCount: a._count.id,
      totalRevenue: Number(a._sum.totalAmount || 0).toFixed(2),
    }));

    return {
      campaign: {
        id: campaign.id,
        name: campaign.name,
        slug: campaign.slug,
        status: campaign.status,
        reqMerchantDiscount: Number(campaign.reqMerchantDiscount),
        startDate: campaign.startDate,
        endDate: campaign.endDate,
      },
      participatingSellersCount: participatingSellers.length,
      participatingSellers,
      submittedItemsCount: submittedProducts.length,
      submittedProducts,
      totalUnitsSold,
      totalRevenue: totalRevenue.toFixed(2),
      totalDiscountsGiven: totalDiscountsGiven.toFixed(2),
      totalItemViews,
      attributionBreakdown,
    };
  }

  // GET APPROVED CAMPAIGN PRODUCTS (FOR BUYER STOREFRONT & CAMPAIGN LANDING PAGE)
  @Get('global-campaigns/:id/products')
  async getCampaignProducts(@Param('id') campaignId: string) {
    const products = await prisma.campaignProduct.findMany({
      where: {
        campaignId,
        status: 'APPROVED',
      },
      include: {
        product: {
          include: {
            organization: {
              select: { id: true, name: true, logo: true, slug: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return products.map(cp => ({
      id: cp.id,
      productId: cp.productId,
      title: cp.product.title,
      image: cp.product.media && cp.product.media.length > 0 ? cp.product.media[0] : null,
      originalPrice: Number(cp.originalPrice),
      campaignPrice: Number(cp.campaignPrice),
      discountPercent: Number(cp.discountPercent),
      stock: cp.product.quantity,
      campaignStockCap: cp.campaignStockCap,
      soldCount: cp.soldCount,
      sellerName: cp.product.organization?.name || 'Verified Seller',
      sellerSlug: cp.product.organization?.slug || null,
      category: cp.product.category,
    }));
  }

  // ----------------------------------------------------
  // DYNAMIC HOMEPAGE CAROUSEL BANNERS & TELEMETRY
  // ----------------------------------------------------

  @Get('carousel')
  @Header('Cache-Control', 'public, max-age=300, stale-while-revalidate=600')
  async getCarouselSlides() {

    let slides = await prisma.carouselSlide.findMany({
      include: {
        campaign: {
          select: { id: true, name: true, slug: true, status: true }
        }
      },
      orderBy: { displayOrder: 'asc' },
    });

    if (slides.length === 0) {
      const seedSlides = [
        {
          title: "Black Friday <br/>Mega Festival '26",
          subtitle: "Explore high-discount flash deals across verified merchants. Instant savings applied at checkout.",
          badgeText: "Featured Sale",
          btnText: "Shop Black Friday",
          imageUrl: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1600&q=80",
          bannerType: 'CAMPAIGN' as const,
          displayOrder: 0,
        },
        {
          title: "Back to School <br/>Curated Essentials",
          subtitle: "Laptops, uniforms, backpacks, and supplies from top-rated brand sellers.",
          badgeText: "Seasonal Sale",
          btnText: "Explore Collection",
          imageUrl: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=1600&q=80",
          bannerType: 'CATEGORY' as const,
          categorySlug: 'laptops',
          displayOrder: 1,
        }
      ];

      for (const s of seedSlides) {
        await prisma.carouselSlide.create({ data: s });
      }

      slides = await prisma.carouselSlide.findMany({
        include: {
          campaign: {
            select: { id: true, name: true, slug: true, status: true }
          }
        },
        orderBy: { displayOrder: 'asc' },
      });
    }

    const activeCount = slides.filter(s => s.isActive).length;

    return {
      activeCount,
      maxActiveLimit: 5,
      slides: slides.map(s => ({
        id: s.id,
        title: s.title,
        subtitle: s.subtitle,
        badgeText: s.badgeText,
        btnText: s.btnText,
        imageUrl: s.imageUrl,
        bannerType: s.bannerType,
        campaignId: s.campaignId,
        campaignSlug: s.campaign?.slug || null,
        shopIds: s.shopIds,
        categorySlug: s.categorySlug,
        displayOrder: s.displayOrder,
        isActive: s.isActive,
        impressions: s.impressions,
        clicks: s.clicks,
        totalSales: Number(s.totalSales).toFixed(2),
      }))
    };
  }

  @Post('carousel')
  async createOrUpdateSlide(@Body() body: any) {
    const { id, title, subtitle, badgeText, btnText, imageUrl, bannerType, campaignId, shopIds, categorySlug, displayOrder, isActive } = body;
    if (!title || !imageUrl) {
      throw new BadRequestException('Title and banner image are required.');
    }

    const willBeActive = isActive !== undefined ? Boolean(isActive) : true;

    // Enforce MAX 5 ACTIVE BANNERS
    if (willBeActive) {
      const activeCount = await prisma.carouselSlide.count({
        where: {
          isActive: true,
          ...(id ? { id: { not: id } } : {})
        }
      });

      if (activeCount >= 5) {
        throw new BadRequestException(
          'Active banner limit (5/5) reached. You must retire (deactivate) an existing banner before activating a new one.'
        );
      }
    }

    if (id) {
      const slide = await prisma.carouselSlide.update({
        where: { id },
        data: {
          title,
          subtitle: subtitle || null,
          badgeText: badgeText || null,
          btnText: btnText || 'Explore Now',
          imageUrl,
          bannerType: bannerType || 'CAMPAIGN',
          campaignId: campaignId || null,
          shopIds: shopIds || [],
          categorySlug: categorySlug || null,
          displayOrder: Number(displayOrder || 0),
          isActive: willBeActive,
        },
      });
      return { success: true, slide };
    } else {
      const slide = await prisma.carouselSlide.create({
        data: {
          title,
          subtitle: subtitle || null,
          badgeText: badgeText || null,
          btnText: btnText || 'Explore Now',
          imageUrl,
          bannerType: bannerType || 'CAMPAIGN',
          campaignId: campaignId || null,
          shopIds: shopIds || [],
          categorySlug: categorySlug || null,
          displayOrder: Number(displayOrder || 0),
          isActive: true,
        },
      });
      return { success: true, slide };
    }
  }

  @Post('carousel/:id/retire')
  async retireSlide(@Param('id') id: string) {
    const slide = await prisma.carouselSlide.update({
      where: { id },
      data: { isActive: false }
    });
    return { success: true, message: 'Banner slide retired and deactivated.', slide };
  }

  @Delete('carousel/:id')
  async deleteSlide(@Param('id') id: string) {
    await prisma.carouselSlide.delete({ where: { id } });
    return { success: true, message: 'Slide deleted' };
  }

  @Post('carousel/:id/track')
  async trackCarouselTelemetry(@Param('id') id: string, @Query('action') action: 'impression' | 'click' | 'sale', @Query('amount') amount?: string) {
    const slide = await prisma.carouselSlide.findUnique({ where: { id } });
    if (!slide) {
      return { success: false, message: 'Slide not found' };
    }

    if (action === 'impression') {
      await prisma.carouselSlide.update({
        where: { id },
        data: { impressions: { increment: 1 } },
      });
    } else if (action === 'click') {
      await prisma.carouselSlide.update({
        where: { id },
        data: { clicks: { increment: 1 } },
      });
    } else if (action === 'sale' && amount) {
      await prisma.carouselSlide.update({
        where: { id },
        data: { totalSales: { increment: Number(amount) } },
      });
    }

    return { success: true };
  }

  // ----------------------------------------------------
  // SECURITY & AUDIT LOGGING API
  // ----------------------------------------------------

  @Get('audit-logs')
  async getAuditLogs() {
    const logs = await prisma.activityLog.findMany({
      take: 100,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { name: true, email: true, image: true, role: true }
        }
      }
    });

    return logs.map(l => ({
      id: l.id,
      title: l.title,
      device: l.device,
      ipAddress: l.ipAddress,
      type: l.type,
      icon: l.icon,
      createdAt: l.createdAt,
      userName: l.user?.name || 'Staff User',
      userEmail: l.user?.email || 'staff@myseller.co',
      userRole: l.user?.role || 'staff',
    }));
  }

  @Post('audit-logs')
  async createAuditLog(@Body() body: any) {
    const { userId, title, device, ipAddress, type, icon } = body;
    if (!userId || !title) {
      throw new BadRequestException('userId and title are required for audit log.');
    }

    const log = await prisma.activityLog.create({
      data: {
        userId,
        title,
        device: device || 'Staff Dashboard (Web)',
        ipAddress: ipAddress || '127.0.0.1',
        type: type || 'info',
        icon: icon || 'ph-shield-check',
      }
    });

    return { success: true, log };
  }

}
