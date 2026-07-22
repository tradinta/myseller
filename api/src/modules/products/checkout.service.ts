import { Injectable, BadRequestException, Inject } from '@nestjs/common';
import { prisma } from '../../auth';
import { Ledger } from '../wallet/ledger.service';
import Stripe from 'stripe';
import { NotificationsService } from '../notifications/notifications.service';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

@Injectable()
export class CheckoutService {
  constructor(
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService
  ) {}

  private async sendPurchaseNotifications(order: any, discountCodeUsed?: string) {
    try {
      // 1. Buyer Notification
      if (order.userId) {
        await this.notificationsService.createNotification({
          userId: order.userId,
          title: 'Order Confirmed',
          body: `Your order ${order.id} for Kes ${Number(order.totalAmount).toLocaleString('en-KE', { minimumFractionDigits: 2 })} has been placed successfully.`,
          type: 'purchase',
          actionUrl: `/profile/orders`,
          actionLabel: 'Track Order',
          metadata: { orderId: order.id, amount: Number(order.totalAmount) },
        });
      }

      // 2. Merchant Notification(s)
      for (const item of order.items) {
        const product = item.product;
        if (product && product.organizationId) {
          const itemShare = Number(item.price) * item.quantity;
          await this.notificationsService.createNotification({
            organizationId: product.organizationId,
            title: 'New Purchase Received',
            body: `You received order ${order.id} for "${product.title}" (Qty: ${item.quantity}) - Kes ${itemShare.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`,
            type: 'purchase',
            actionUrl: `/orders/${order.id}`,
            actionLabel: 'View Order',
            metadata: { orderId: order.id, productId: product.id, quantity: item.quantity, amount: itemShare },
          });
        }
      }

      // 3. Influencer Notification
      if (discountCodeUsed) {
        const promo = await prisma.promotion.findFirst({
          where: { code: discountCodeUsed.trim().toUpperCase() },
          include: { influencer: true },
        });

        if (promo && promo.influencerId && promo.influencer) {
          const totalRevenueDriven = Number(order.totalAmount);
          const isPercent = promo.payoutType === 'PERCENTAGE';
          const payoutRate = Number(promo.payoutValue);
          const computedPayout = isPercent
            ? (totalRevenueDriven * payoutRate) / 100
            : payoutRate * order.items.reduce((sum: number, item: any) => sum + item.quantity, 0);

          await this.notificationsService.createNotification({
            userId: promo.influencer.userId,
            title: 'Promo Code Used!',
            body: `Someone used your code ${promo.code}. You earned Kes ${computedPayout.toLocaleString('en-KE', { minimumFractionDigits: 2 })}!`,
            type: 'code_use',
            actionUrl: `/profile/influencer`,
            actionLabel: 'View Earnings',
            metadata: { orderId: order.id, code: promo.code, earned: computedPayout },
          });
        }
      }
    } catch (errNotif: any) {
      console.error('Failed to send purchase/code_use notifications:', errNotif.message);
    }
  }

  async handleCheckout(body: any) {
    const {
      userId,
      guestEmail,
      guestPhone,
      customerName,
      deliveryAddress,
      paymentMethod,
      items,
      referrerSource,
      discountCode,
      purchaseDurationSeconds,
      userAgent,
      ipAddress,
      embed,
      mpesaNumber,
    } = body;

    if (!customerName || !deliveryAddress || !items || !Array.isArray(items) || items.length === 0) {
      throw new BadRequestException('Invalid checkout parameters');
    }

    try {
      // 1. Validate all products and stock levels first
      const dbItems: any[] = [];
      let totalAmount = 0;

      for (const item of items) {
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
        });

        if (!product) {
          throw new Error(`Product not found: ${item.productId}`);
        }

        const price = Number(product.price);
        const reqQty = parseInt(item.quantity, 10);

        if (product.quantity < reqQty) {
          throw new Error(
            `Insufficient stock for product: ${product.title}. Available: ${product.quantity}, requested: ${reqQty}`
          );
        }

        dbItems.push({
          productId: product.id,
          productSku: product.sku,
          sellerId: product.organizationId || 'default-seller',
          quantity: reqQty,
          price,
          totalPrice: price * reqQty,
          currentStock: product.quantity,
          status: product.status,
        });
        totalAmount += price * reqQty;
      }

      // 2. Validate promo/discount code
      let promotion: any = null;
      let discountPercent = 0;
      let discountFlat = 0;

      if (discountCode) {
        const promoCodeClean = discountCode.trim().toUpperCase();
        promotion = await prisma.promotion.findUnique({
          where: { code: promoCodeClean },
          include: {
            influencer: true,
          },
        });

        if (!promotion) {
          throw new Error(`Promotion code "${promoCodeClean}" does not exist.`);
        }

        if (promotion.status !== 'ACTIVE') {
          throw new Error(`Promotion code "${promoCodeClean}" is no longer active.`);
        }

        const now = new Date();
        if (promotion.startDate > now || (promotion.endDate && promotion.endDate < now)) {
          throw new Error(`Promotion code "${promoCodeClean}" has expired.`);
        }

        if (promotion.maxUses > 0 && promotion.usesCount >= promotion.maxUses) {
          throw new Error(`Promotion code "${promoCodeClean}" has reached its limit.`);
        }

        // Ensure the promotion code belongs to the shop/organization of the products in the cart
        const promotionOrgId = promotion.organizationId;
        const invalidItem = dbItems.find((item) => item.sellerId !== promotionOrgId);
        if (invalidItem) {
          throw new Error(`Promo code "${promoCodeClean}" is only valid for items from its respective shop.`);
        }

        // Prevent self-referral exploit
        if (promotion.influencer && promotion.influencer.userId === userId) {
          throw new Error(`Self-referrals are not permitted. You cannot redeem your own creator promotion code.`);
        }

        if (promotion.discountType === 'PERCENTAGE') {
          discountPercent = Number(promotion.discountValue);
        } else {
          discountFlat = Number(promotion.discountValue);
        }
      }

      // Apply discount to totalAmount
      const subtotalAmount = totalAmount;
      let finalTotalAmount = totalAmount;
      if (promotion) {
        if (discountPercent > 0) {
          finalTotalAmount = Math.max(0, totalAmount * (1 - discountPercent / 100));
        } else if (discountFlat > 0) {
          finalTotalAmount = Math.max(0, totalAmount - discountFlat);
        }

        // Increment promo code usage and telemetry
        await prisma.promotion.update({
          where: { id: promotion.id },
          data: {
            usesCount: { increment: 1 },
            totalRevenue: { increment: finalTotalAmount }
          }
        }).catch(err => console.error("Failed to update promo stats on checkout:", err));
      }

      const discountFactor = subtotalAmount > 0 ? finalTotalAmount / subtotalAmount : 1;
      totalAmount = finalTotalAmount;

      // 3. Deduct stock levels sequentially
      for (const dbItem of dbItems) {
        await prisma.product.update({
          where: { id: dbItem.productId },
          data: {
            quantity: dbItem.currentStock - dbItem.quantity,
            status: dbItem.currentStock - dbItem.quantity === 0 ? 'Out of Stock' : dbItem.status,
          },
        });
      }

      // Save user mpesa number if user is logged in
      if (userId && mpesaNumber) {
        await prisma.user.update({
          where: { id: userId },
          data: { mpesaNumber }
        }).catch(err => console.error("Failed to update user's mpesaNumber:", err));
      }

      // 4. Create Order
      const orderId = `ord-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const order = await prisma.order.create({
        data: {
          id: orderId,
          userId: userId || null,
          guestEmail: guestEmail || null,
          guestPhone: guestPhone || null,
          customerName,
          deliveryAddress,
          paymentMethod: paymentMethod || 'stripe',
          paymentStatus: 'pending',
          orderStatus: 'pending',
          totalAmount,
          mpesaNumber: mpesaNumber || null,
        },
      });

      // 5. Create OrderItems
      for (const dbItem of dbItems) {
        await prisma.orderItem.create({
          data: {
            id: `ordi-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            orderId,
            productId: dbItem.productId,
            quantity: dbItem.quantity,
            price: dbItem.price * discountFactor, // Save actual discounted unit price in OrderItem
          },
        });
      }

      // Record aggregated PurchaseAnalytics once for the entire order
      if (dbItems.length > 0) {
        const firstItem = dbItems[0];
        const totalQty = dbItems.reduce((sum, item) => sum + item.quantity, 0);
        const avgUnitPrice = totalQty > 0 ? totalAmount / totalQty : 0;

        await prisma.purchaseAnalytics.create({
          data: {
            id: `anl-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            orderId,
            buyerId: userId || null,
            buyerEmail: guestEmail || (userId ? 'registered-buyer@myseller.com' : 'guest-buyer@myseller.com'),
            buyerPhone: guestPhone || '0700000000',
            sellerId: firstItem.sellerId,
            productId: firstItem.productId,
            productSku: firstItem.productSku,
            quantity: totalQty,
            unitPrice: avgUnitPrice,
            totalAmount: totalAmount,
            paymentMethod: paymentMethod || 'stripe',
            transactionStatus: 'pending',
            deliveryLocation: deliveryAddress.split(',')[0] || 'Unknown',
            userAgent: userAgent || null,
            ipAddress: ipAddress || null,
            referrerSource: referrerSource || null,
            discountCode: discountCode || null,
            purchaseDurationSeconds: purchaseDurationSeconds ? parseInt(purchaseDurationSeconds, 10) : null,
          },
        });
      }

      // 6. Clear cart if logged in
      if (userId) {
        await prisma.cartItem.deleteMany({
          where: { userId },
        });
      }

      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

      // 7. Handle Wallet Payment Method
      if (paymentMethod === 'wallet') {
        if (!userId) {
          throw new Error(
            'Wallet checkout requires a logged-in account. Please log in to complete your purchase using MySeller Wallet.'
          );
        }

        let wallet = await prisma.wallet.findUnique({
          where: { userId },
        });

        if (!wallet) {
          wallet = await prisma.wallet.create({
            data: {
              userId,
              balance: 0.00,
              currency: 'KES',
            },
          });
        }

        const LIMIT_AMOUNT = 750;
        if (totalAmount > LIMIT_AMOUNT) {
          throw new Error(
            `Wallet purchases are temporarily capped at a maximum of Kes ${LIMIT_AMOUNT} per transaction as we roll out this feature. Your order of Kes ${totalAmount.toLocaleString('en-KE', { minimumFractionDigits: 2 })} exceeds this limit. Please use an external payment method or adjust your cart.`
          );
        }

        if (Number(wallet.balance) < totalAmount) {
          throw new Error(
            `Insufficient wallet balance. You need Kes ${totalAmount.toLocaleString('en-KE', { minimumFractionDigits: 2 })} but only have Kes ${Number(wallet.balance).toLocaleString('en-KE', { minimumFractionDigits: 2 })}.`
          );
        }

        const updatedOrder = await prisma.$transaction(async (tx) => {
          // Locked read to prevent double-spending race conditions
          const lockedWalletArr: any[] = await tx.$queryRawUnsafe(
            `SELECT balance FROM wallet WHERE "userId" = $1 FOR UPDATE`,
            userId
          );
          const currentBalance = Number(lockedWalletArr[0]?.balance ?? 0);
          if (currentBalance < totalAmount) {
            throw new Error('Insufficient wallet balance.');
          }

          // F. Update order status to paid and processing
          const finalizedOrder = await tx.order.update({
            where: { id: order.id },
            data: {
              paymentStatus: 'paid',
              orderStatus: 'processing',
            },
            include: {
              items: {
                include: {
                  product: true,
                },
              },
            },
          });

          // G. Update transactionStatus in analytics
          await tx.purchaseAnalytics.updateMany({
            where: { orderId: order.id },
            data: {
              transactionStatus: 'paid',
            },
          });

          // H. Record journal entry in double-entry ledger (auto-syncs Wallet cache, promo stats, etc.)
          await Ledger.recordCheckoutPayment(tx, finalizedOrder, discountCode, 'wallet');

          return finalizedOrder;
        }, {
          maxWait: 15000,
          timeout: 35000
        });

        this.sendPurchaseNotifications(updatedOrder, discountCode).catch((errNotif) => {
          console.error('Wallet payment notification error:', errNotif.message);
        });

        return {
          success: true,
          message: 'Order paid successfully using MySeller Wallet balance.',
          order: updatedOrder,
          checkoutUrl: `${appUrl}/checkout/success?order_id=${order.id}`,
          walletPaid: true,
        };
      }

      // 8. Initialize Stripe Payment Intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(totalAmount * 100),
        currency: 'kes',
        receipt_email: guestEmail || undefined,
        metadata: {
          orderId: order.id,
          userId: userId || 'guest',
          discountCode: discountCode || '',
        },
      });

      return {
        success: true,
        message: 'Stripe payment intent initialized successfully.',
        order,
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      };
    } catch (err: any) {
      console.error('Secure checkout failed:', err.message);
      try {
        await prisma.failedCheckout.create({
          data: {
            email: guestEmail || (userId ? 'registered-buyer@myseller.com' : null),
            userId: userId || null,
            cartItems: items || [],
            errorMessage: err.message || 'Unknown checkout error',
          },
        });
      } catch (logErr: any) {
        console.error('Failed to record checkout failure:', logErr.message);
      }
      throw new BadRequestException(err.message || 'Checkout failed due to system/stock issues');
    }
  }

  async confirmCheckout(sessionId: string) {
    if (!sessionId) {
      throw new BadRequestException('Session ID is required');
    }
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ['payment_intent.payment_method'],
      });
      if (session.payment_status === 'paid') {
        const orderId = session.metadata?.orderId;
        const discountCodeUsed = session.metadata?.discountCode;

        let order = null;
        if (orderId) {
          // Check if order is already confirmed to prevent duplicate notifications
          const existingOrder = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
              items: {
                include: {
                  product: true,
                },
              },
            },
          });

          if (existingOrder && existingOrder.paymentStatus === 'paid') {
            return { success: true, paymentStatus: 'paid', order: existingOrder };
          }

          const paymentIntent = session.payment_intent;
          let cardBrand: string | null = null;
          let cardLast4: string | null = null;
          let stripeAuthCode: string | null = null;

          if (paymentIntent && typeof paymentIntent === 'object') {
            stripeAuthCode = (paymentIntent as any).id || null;
            const paymentMethod = (paymentIntent as any).payment_method;
            if (paymentMethod && typeof paymentMethod === 'object' && paymentMethod.type === 'card') {
              cardBrand = paymentMethod.card?.brand || null;
              cardLast4 = paymentMethod.card?.last4 || null;
            }
          }

          order = await prisma.$transaction(async (tx) => {
            const updatedOrder = await tx.order.update({
              where: { id: orderId },
              data: {
                paymentStatus: 'paid',
                orderStatus: 'processing',
                cardBrand,
                cardLast4,
                stripeAuthCode,
              },
              include: {
                items: {
                  include: {
                    product: true,
                  },
                },
              },
            });

            await tx.purchaseAnalytics.updateMany({
              where: { orderId },
              data: {
                transactionStatus: 'paid',
              },
            });

            await Ledger.recordCheckoutPayment(tx, updatedOrder, discountCodeUsed, 'stripe');

            return updatedOrder;
          }, {
            maxWait: 15000,
            timeout: 35000
          });
        }
        if (order) {
          this.sendPurchaseNotifications(order, discountCodeUsed).catch((errNotif) => {
            console.error('Stripe payment confirmation notification error:', errNotif.message);
          });
        }
        return { success: true, paymentStatus: 'paid', order };
      }
      return { success: false, paymentStatus: session.payment_status, order: null };
    } catch (err: any) {
      console.error('Failed to confirm checkout payment:', err.message);
      throw new BadRequestException('Failed to verify payment status');
    }
  }

  async confirmPaymentIntent(paymentIntentId: string, orderId: string) {
    if (!paymentIntentId || !orderId) {
      throw new BadRequestException('Payment Intent ID and Order ID are required');
    }
    try {
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId, {
        expand: ['payment_method'],
      });

      if (paymentIntent.status === 'succeeded') {
        const orderId = paymentIntent.metadata?.orderId;
        const discountCodeUsed = paymentIntent.metadata?.discountCode;

        let order = null;
        if (orderId) {
          // Check if order is already confirmed to prevent duplicate notifications
          const existingOrder = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
              items: {
                include: {
                  product: true,
                },
              },
            },
          });

          if (existingOrder && existingOrder.paymentStatus === 'paid') {
            return { success: true, paymentStatus: 'paid', order: existingOrder };
          }

          let cardBrand: string | null = null;
          let cardLast4: string | null = null;
          const stripeAuthCode = paymentIntent.id;

          const paymentMethod = paymentIntent.payment_method;
          if (paymentMethod && typeof paymentMethod === 'object' && paymentMethod.type === 'card') {
            cardBrand = paymentMethod.card?.brand || null;
            cardLast4 = paymentMethod.card?.last4 || null;
          }

          order = await prisma.$transaction(async (tx) => {
            const updatedOrder = await tx.order.update({
              where: { id: orderId },
              data: {
                paymentStatus: 'paid',
                orderStatus: 'processing',
                cardBrand,
                cardLast4,
                stripeAuthCode,
              },
              include: {
                items: {
                  include: {
                    product: true,
                  },
                },
              },
            });

            await tx.purchaseAnalytics.updateMany({
              where: { orderId },
              data: {
                transactionStatus: 'paid',
              },
            });

            await Ledger.recordCheckoutPayment(tx, updatedOrder, discountCodeUsed, 'stripe');

            return updatedOrder;
          }, {
            maxWait: 15000,
            timeout: 35000
          });
        }
        if (order) {
          this.sendPurchaseNotifications(order, discountCodeUsed).catch((errNotif) => {
            console.error('Stripe payment confirmation notification error:', errNotif.message);
          });
        }
        return { success: true, paymentStatus: 'paid', order };
      }
      return { success: false, paymentStatus: paymentIntent.status, order: null };
    } catch (err: any) {
      console.error('Failed to confirm payment intent:', err.message);
      throw new BadRequestException('Failed to verify payment intent status');
    }
  }

  async validatePromoCode(code: string, orgId: string, userId?: string) {
    if (!code || !orgId) {
      throw new BadRequestException('code and orgId query parameters are required.');
    }

    const promoCodeClean = code.trim().toUpperCase();
    const promotion = await prisma.promotion.findUnique({
      where: { code: promoCodeClean },
      include: {
        influencer: true,
      },
    });

    if (!promotion) {
      return { valid: false, message: 'Promo code does not exist.' };
    }

    if (promotion.organizationId !== orgId) {
      return { valid: false, message: 'Promo code belongs to another shop.' };
    }

    if (promotion.status !== 'ACTIVE') {
      return { valid: false, message: 'Promo code is no longer active.' };
    }

    const now = new Date();
    if (promotion.startDate > now || (promotion.endDate && promotion.endDate < now)) {
      return { valid: false, message: 'Promo code has expired.' };
    }

    if (promotion.maxUses > 0 && promotion.usesCount >= promotion.maxUses) {
      return { valid: false, message: 'Promo code has reached its usage limit.' };
    }

    if (promotion.influencer && promotion.influencer.userId === userId) {
      return { valid: false, message: 'You cannot redeem your own creator promotion code.' };
    }

    return {
      valid: true,
      discountType: promotion.discountType,
      discountValue: Number(promotion.discountValue),
      message:
        promotion.discountType === 'PERCENTAGE'
          ? `${promotion.discountValue}% discount applied!`
          : `Kes ${Number(promotion.discountValue).toLocaleString('en-KE')} discount applied!`,
    };
  }

  async validateCheckout(items: { productId: string; quantity: number }[]) {
    if (!items || !Array.isArray(items) || items.length === 0) {
      throw new BadRequestException('No items to validate');
    }
    
    const errors: string[] = [];
    
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        include: { organization: true }
      });
      
      if (!product) {
        errors.push(`Item "${item.productId}" is no longer available.`);
        continue;
      }
      
      if (product.status === 'deleted' || product.status === 'inactive') {
        errors.push(`"${product.title}" has been taken down by the seller.`);
        continue;
      }
      
      const reqQty = parseInt(item.quantity as any, 10);
      if (product.quantity < reqQty) {
        errors.push(`"${product.title}" is out of stock (Available: ${product.quantity}, requested: ${reqQty}).`);
      }
      
      if (product.organization) {
        const org = product.organization;
        let suspended = false;
        let offline = false;
        if (org.metadata) {
          try {
            const meta = JSON.parse(org.metadata);
            suspended = meta.suspended === true || meta.suspended === 'true';
            offline = meta.status === 'offline' || meta.offline === true || meta.offline === 'true';
          } catch {}
        }
        
        if (suspended) {
          errors.push(`Shop "${org.name}" is suspended and cannot receive orders.`);
        } else if (offline) {
          errors.push(`Shop "${org.name}" is currently offline. Please try again later.`);
        }
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }

  async logFailedCheckout(body: { email?: string; userId?: string; cartItems: any; errorMessage: string }) {
    try {
      const log = await prisma.failedCheckout.create({
        data: {
          email: body.email || null,
          userId: body.userId || null,
          cartItems: body.cartItems || {},
          errorMessage: body.errorMessage || 'Validation failed',
        }
      });
      return { success: true, id: log.id };
    } catch (e: any) {
      console.error('Failed to log failed checkout:', e.message);
      return { success: false };
    }
  }
}
