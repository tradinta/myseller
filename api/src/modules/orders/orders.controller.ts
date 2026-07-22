import { Controller, Get, Post, Body, BadRequestException, Param, Query, NotFoundException, Inject, UseGuards, Req, ForbiddenException } from '@nestjs/common';
import { prisma } from '../../auth';
import { Ledger } from '../wallet/ledger.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuthGuard } from '../../guards/auth.guard';

@Controller('api/orders')
@UseGuards(AuthGuard)
export class OrdersController {

  constructor(
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService
  ) {}

  @Get('user-orders')
  async getUserOrders(@Query('userId') userId: string, @Req() req: any) {
    if (!userId) {
      throw new BadRequestException('userId is required');
    }
    
    // Verify caller owns this userId or has admin role
    const caller = req.user;
    if (caller.id !== userId && caller.role !== 'admin') {
      throw new ForbiddenException('Access denied. You can only view your own orders.');
    }

    try {
      const orders = await prisma.order.findMany({
        where: { userId },
        include: {
          items: {
            include: {
              product: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
      return orders;
    } catch (err: any) {
      console.error('Failed to fetch user orders:', err.message);
      throw new BadRequestException(`Failed to retrieve orders: ${err.message}`);
    }
  }

  @Get('seller-orders')
  async getSellerOrders(@Query('orgId') orgId: string, @Req() req: any) {
    if (!orgId) {
      throw new BadRequestException('orgId is required');
    }

    // Verify caller belongs to this organization or has admin role
    const caller = req.user;
    if (caller.role !== 'admin') {
      const membership = await prisma.member.findFirst({
        where: { userId: caller.id, organizationId: orgId }
      });
      if (!membership) {
        throw new ForbiddenException('Access denied. You are not a member of this store organization.');
      }
    }

    try {
      const orders = await prisma.order.findMany({
        where: {
          items: {
            some: {
              product: {
                organizationId: orgId
              }
            }
          }
        },
        include: {
          items: {
            include: {
              product: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
      return orders;
    } catch (err: any) {
      console.error('Failed to fetch seller orders:', err.message);
      throw new BadRequestException(`Failed to retrieve seller orders: ${err.message}`);
    }
  }


  @Get('seller-refunds')
  async getSellerRefunds(@Query('orgId') orgId: string, @Req() req: any) {
    if (!orgId) {
      throw new BadRequestException('orgId is required');
    }

    const caller = req.user;
    if (caller.role !== 'admin') {
      const membership = await prisma.member.findFirst({
        where: { userId: caller.id, organizationId: orgId }
      });
      if (!membership) {
        throw new ForbiddenException('Access denied. You are not a member of this store organization.');
      }
    }

    try {
      const refunds = await prisma.refundLog.findMany({
        where: {
          order: {
            items: {
              some: {
                product: {
                  organizationId: orgId
                }
              }
            }
          }
        },
        include: {
          order: {
            include: {
              items: {
                include: {
                  product: true
                }
              }
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
      return refunds;
    } catch (err: any) {
      console.error('Failed to fetch seller refunds:', err.message);
      throw new BadRequestException(`Failed to retrieve refunds: ${err.message}`);
    }
  }

  @Post('manual')
  async createManualOrder(@Body() body: {
    customerName: string;
    customerEmail: string;
    totalAmount: number;
    orderStatus: string;
    paymentStatus: string;
    orgId: string;
  }) {
    const { customerName, customerEmail, totalAmount, orderStatus, paymentStatus, orgId } = body;
    if (!customerName || !customerEmail || !orgId) {
      throw new BadRequestException('customerName, customerEmail, and orgId are required');
    }
    try {
      const product = await prisma.product.findFirst({
        where: { organizationId: orgId }
      });
      if (!product) {
        throw new BadRequestException('Must have at least one product in the shop to create a manual order');
      }
      const order = await prisma.order.create({
        data: {
          customerName,
          guestEmail: customerEmail,
          deliveryAddress: 'Manual Order / Counter Pickup',
          totalAmount,
          orderStatus,
          paymentStatus,
          items: {
            create: {
              productId: product.id,
              quantity: 1,
              price: totalAmount
            }
          }
        }
      });
      return order;
    } catch (err: any) {
      console.error('Failed to create manual order:', err.message);
      throw new BadRequestException(`Failed to create manual order: ${err.message}`);
    }
  }

  @Post(':id/status')
  async updateOrderStatus(@Param('id') orderId: string, @Body() body: { status: string }) {
    const { status } = body;
    if (!status) {
      throw new BadRequestException('status is required');
    }
    try {
      const order = await prisma.order.update({
        where: { id: orderId },
        data: { orderStatus: status },
        include: {
          items: {
            include: {
              product: true
            }
          }
        }
      });

      // Dispatch order_status notification to buyer
      if (order.userId) {
        try {
          await this.notificationsService.createNotification({
            userId: order.userId,
            title: `Order Status Updated`,
            body: `Your order ${order.id} status has been updated to: ${status}.`,
            type: 'order_status',
            actionUrl: `/profile/orders`,
            actionLabel: `Track Order`,
            metadata: { orderId: order.id, status }
          });
        } catch (errNotif: any) {
          console.error('Failed to send status update notification:', errNotif.message);
        }
      }

      return order;
    } catch (err: any) {
      console.error('Failed to update order status:', err.message);
      throw new BadRequestException(`Failed to update order status: ${err.message}`);
    }
  }

  @Post(':id/cancel')
  async cancelOrder(
    @Param('id') orderId: string,
    @Body() body?: { reason?: string }
  ) {
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          items: {
            include: {
              product: true
            }
          },
          analytics: true
        }
      });

      if (!order) {
        throw new BadRequestException('Order not found');
      }

      // Enforce: only available for orders still in processing (or pending)
      const currentStatus = order.orderStatus?.toLowerCase() || 'pending';
      if (currentStatus !== 'processing' && currentStatus !== 'pending') {
        throw new BadRequestException(`Only orders still in processing can be cancelled. Current status is: ${order.orderStatus}`);
      }

      // Perform transactional updates
      const updatedOrder = await prisma.$transaction(async (tx) => {
        let paymentStatus = order.paymentStatus;
        
        // If paid, we refund the order
        if (order.paymentStatus === 'paid') {
          paymentStatus = 'refunded';
          
          // Write RefundLog
          await tx.refundLog.create({
            data: {
              orderId,
              amountRefunded: order.totalAmount,
              reason: body?.reason || 'Customer Cancellation',
              refundedByUserId: order.userId || 'system'
            }
          });

          // Record double-entry ledger refund/reversal (auto-syncs all wallet caches, promo stats, etc.)
          await Ledger.recordRefund(tx, orderId, body?.reason || 'Customer Cancellation');
        }

        // Restore items stock (restocking)
        for (const item of order.items) {
          const product = item.product;
          if (product) {
            const newQty = product.quantity + item.quantity;
            await tx.product.update({
              where: { id: product.id },
              data: {
                quantity: newQty,
                status: newQty > 0 ? 'In Stock' : product.status
              }
            });
          }
        }

        // Update order status to cancelled
        const updated = await tx.order.update({
          where: { id: orderId },
          data: {
            orderStatus: 'cancelled',
            paymentStatus,
            cancelReason: body?.reason || 'Customer Cancellation'
          }
        });

        // Update purchase analytics status
        await tx.purchaseAnalytics.updateMany({
          where: { orderId },
          data: {
            transactionStatus: paymentStatus === 'refunded' ? 'refunded' : 'cancelled'
          }
        });

        return updated;
      }, {
        maxWait: 15000,
        timeout: 35000
      });

      // Dispatch order_status notification to buyer
      if (updatedOrder.userId) {
        try {
          await this.notificationsService.createNotification({
            userId: updatedOrder.userId,
            title: `Order Cancelled`,
            body: `Your order ${updatedOrder.id} has been cancelled${updatedOrder.paymentStatus === 'refunded' ? ' and refunded to your wallet' : ''}.`,
            type: 'order_status',
            actionUrl: `/profile/orders`,
            actionLabel: `Track Order`,
            metadata: { orderId: updatedOrder.id, status: 'cancelled' }
          });
        } catch (errNotif: any) {
          console.error('Failed to send status update notification:', errNotif.message);
        }
      }

      // Dispatch cancellation notification to each merchant/seller owner
      for (const item of order.items) {
        const product = item.product;
        if (product && product.organizationId) {
          try {
            const ownerMember = await prisma.member.findFirst({
              where: { organizationId: product.organizationId, role: { in: ['owner', 'OWNER'] } }
            });
            const merchantUserId = ownerMember?.userId;
            if (merchantUserId) {
              await this.notificationsService.createNotification({
                userId: merchantUserId,
                title: `Order #${order.id.slice(0, 8)} Cancelled`,
                body: `The buyer cancelled Order #${order.id.slice(0, 8)}. Sales and balances have been adjusted.`,
                type: 'order_status',
                actionUrl: `/portal/orders`,
                actionLabel: `View Orders`,
                metadata: { orderId: order.id, status: 'cancelled' }
              });
            }
          } catch (errMerchNotif) {
            console.error('Failed to notify merchant:', errMerchNotif);
          }
        }
      }

      return updatedOrder;
    } catch (err: any) {
      console.error('Failed to cancel order:', err.message);
      throw new BadRequestException(`Failed to cancel order: ${err.message}`);
    }
  }

  @Get(':id/refund-impact')
  async getRefundImpact(@Param('id') orderId: string) {
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          items: {
            include: {
              product: true
            }
          },
          analytics: true
        }
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      const merchantRevenue = Number(order.totalAmount);
      const items = order.items.map(item => ({
        productName: item.product?.title || 'Unknown Product',
        quantity: item.quantity,
        sku: item.product?.sku || 'N/A'
      }));

      let influencerName = null;
      let commissionAmount = 0;
      let promoCode = null;

      if (order.analytics?.discountCode) {
        const promo = await prisma.promotion.findFirst({
          where: { code: order.analytics.discountCode.trim().toUpperCase() },
          include: {
            influencer: {
              include: {
                user: {
                  select: { name: true }
                }
              }
            }
          }
        });

        if (promo) {
          promoCode = promo.code;
          if (promo.influencer) {
            influencerName = promo.influencer.user.name;
            const isPercent = promo.payoutType === 'PERCENTAGE';
            const payoutRate = Number(promo.payoutValue);
            commissionAmount = isPercent
              ? (merchantRevenue * payoutRate) / 100
              : payoutRate * order.items.reduce((sum, item) => sum + item.quantity, 0);
          }
        }
      }

      const buyerName = order.customerName || 'Guest Buyer';
      const buyerRefundAmount = Number(order.totalAmount);

      return {
        merchantRevenue,
        items,
        influencerName,
        commissionAmount,
        promoCode,
        buyerName,
        buyerRefundAmount
      };
    } catch (err: any) {
      if (err instanceof NotFoundException) throw err;
      throw new BadRequestException(`Failed to get refund impact: ${err.message}`);
    }
  }

  @Post(':id/refund')
  async refundOrder(
    @Param('id') orderId: string,
    @Body() body?: { reason?: string }
  ) {
    try {
      // 1. Fetch order with details
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          items: {
            include: {
              product: true
            }
          },
          analytics: true
        }
      });

      if (!order) {
        throw new BadRequestException('Order not found');
      }

      if (order.paymentStatus !== 'paid') {
        throw new BadRequestException(`Order cannot be refunded because its current payment status is: ${order.paymentStatus}`);
      }

      // 2. Perform transactional updates
      const refundedOrder = await prisma.$transaction(async (tx) => {
        // A. Update order status
        const updated = await tx.order.update({
          where: { id: orderId },
          data: {
            paymentStatus: 'refunded',
            orderStatus: 'cancelled'
          }
        });

        // Update purchase analytics status
        await tx.purchaseAnalytics.updateMany({
          where: { orderId },
          data: {
            transactionStatus: 'refunded'
          }
        });

        // B. Write RefundLog
        await tx.refundLog.create({
          data: {
            orderId,
            amountRefunded: order.totalAmount,
            reason: body?.reason || 'Customer Refund request',
            refundedByUserId: order.userId || 'system'
          }
        });

        // C. Credit buyer's wallet if they are registered
        // C. Record double-entry ledger refund/reversal (auto-syncs all wallet caches, promo stats, etc.)
        await Ledger.recordRefund(tx, orderId, body?.reason || 'Customer Refund request');

        // F. Restore items stock (restocking)
        for (const item of order.items) {
          const product = item.product;
          if (product) {
            const newQty = product.quantity + item.quantity;
            await tx.product.update({
              where: { id: product.id },
              data: {
                quantity: newQty,
                status: newQty > 0 ? 'In Stock' : product.status
              }
            });
          }
        }

        return updated;
      }, {
        maxWait: 15000,
        timeout: 35000
      });

      // Dispatch order_status notification to buyer
      if (refundedOrder.userId) {
        try {
          await this.notificationsService.createNotification({
            userId: refundedOrder.userId,
            title: `Order Refunded`,
            body: `Your order ${refundedOrder.id} has been refunded (Kes ${Number(order.totalAmount).toLocaleString('en-KE', { minimumFractionDigits: 2 })}).`,
            type: 'order_status',
            actionUrl: `/profile/orders`,
            actionLabel: `Track Order`,
            metadata: { orderId: refundedOrder.id, status: 'refunded', amount: Number(order.totalAmount) }
          });
        } catch (errNotif: any) {
          console.error('Failed to send status update notification:', errNotif.message);
        }
      }

      return refundedOrder;
    } catch (err: any) {
      console.error('Failed to refund order:', err.message);
      throw new BadRequestException(`Failed to refund order: ${err.message}`);
    }
  }

  @Post('bulk-fulfillment')
  async bulkFulfillment(@Body() body: { orderIds: string[] }) {
    const { orderIds } = body;
    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      throw new BadRequestException('orderIds is required and must be an array');
    }
    try {
      const ordersToFulfill = await prisma.order.findMany({
        where: { id: { in: orderIds } }
      });

      const updated = await prisma.order.updateMany({
        where: {
          id: { in: orderIds }
        },
        data: {
          orderStatus: 'shipped'
        }
      });

      // Dispatch order_status notifications to all buyers
      for (const order of ordersToFulfill) {
        if (order.userId) {
          try {
            await this.notificationsService.createNotification({
              userId: order.userId,
              title: `Order Shipped`,
              body: `Your order ${order.id} has been shipped.`,
              type: 'order_status',
              actionUrl: `/profile/orders`,
              actionLabel: `Track Order`,
              metadata: { orderId: order.id, status: 'shipped' }
            });
          } catch (errNotif: any) {
            console.error('Failed to send status update notification in bulk:', errNotif.message);
          }
        }
      }

      return { success: true, count: updated.count };
    } catch (err: any) {
      console.error('Failed to bulk fulfill orders:', err.message);
      throw new BadRequestException(`Failed to bulk fulfill orders: ${err.message}`);
    }
  }

  @Post('bulk-cancel')
  async bulkCancel(@Body() body: { orderIds: string[] }) {
    const { orderIds } = body;
    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      throw new BadRequestException('orderIds is required and must be an array');
    }
    try {
      const orders = await prisma.order.findMany({
        where: { id: { in: orderIds } }
      });
      const unpaidOrders = orders.filter(o => o.paymentStatus !== 'paid');
      const unpaidIds = unpaidOrders.map(o => o.id);
      
      let count = 0;
      if (unpaidIds.length > 0) {
        const result = await prisma.order.updateMany({
          where: { id: { in: unpaidIds } },
          data: {
            orderStatus: 'cancelled'
          }
        });
        count = result.count;
      }
      
      const skippedCount = orders.length - unpaidIds.length;
      return {
        success: true,
        count,
        skippedCount,
        skippedIds: orders.filter(o => o.paymentStatus === 'paid').map(o => o.id)
      };
    } catch (err: any) {
      console.error('Failed to bulk cancel orders:', err.message);
      throw new BadRequestException(`Failed to bulk cancel: ${err.message}`);
    }
  }

  @Get(':id')
  async getOrder(@Param('id') id: string) {
    try {
      const order = await prisma.order.findUnique({
        where: { id },
        include: {
          items: {
            include: {
              product: true
            }
          },
          analytics: true,
          fulfillment: true
        }
      });
      if (!order) {
        throw new NotFoundException('Order not found');
      }

      let promotionInfo = null;
      if (order.analytics?.discountCode) {
        promotionInfo = await prisma.promotion.findFirst({
          where: { code: order.analytics.discountCode },
          include: {
            influencer: {
              include: {
                user: true
              }
            }
          }
        });
      }

      return {
        ...order,
        promotionInfo
      };
    } catch (err: any) {
      if (err instanceof NotFoundException) {
        throw err;
      }
      console.error('Failed to fetch order from Postgres:', err.message);
      throw new BadRequestException(`Failed to retrieve order: ${err.message}`);
    }
  }

  @Post(':id/fulfill')
  async fulfillOrder(@Param('id') orderId: string, @Body() body: {
    method: string;
    carrierName: string;
    trackingNumber?: string;
    vehiclePlate?: string;
    driverPhone?: string;
    pickupOffice?: string;
    notes?: string;
  }) {
    const { method, carrierName, trackingNumber, vehiclePlate, driverPhone, pickupOffice, notes } = body;
    if (!method || !carrierName) {
      throw new BadRequestException('method and carrierName are required');
    }
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId }
      });
      if (!order) {
        throw new NotFoundException('Order not found');
      }

      // Upsert fulfillment record
      const fulfillment = await prisma.fulfillment.upsert({
        where: { orderId },
        create: {
          orderId,
          method,
          carrierName,
          trackingNumber,
          vehiclePlate,
          driverPhone,
          pickupOffice,
          notes
        },
        update: {
          method,
          carrierName,
          trackingNumber,
          vehiclePlate,
          driverPhone,
          pickupOffice,
          notes
        }
      });

      // Update orderStatus to shipped
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: {
          orderStatus: 'shipped'
        },
        include: {
          items: {
            include: {
              product: true
            }
          },
          analytics: true,
          fulfillment: true
        }
      });

      // Dispatch order_status notification to buyer
      if (updatedOrder.userId) {
        try {
          await this.notificationsService.createNotification({
            userId: updatedOrder.userId,
            title: `Order Shipped`,
            body: `Your order ${updatedOrder.id} has been shipped via ${carrierName}. Tracking number: ${trackingNumber || 'N/A'}.`,
            type: 'order_status',
            actionUrl: `/profile/orders`,
            actionLabel: `Track Shipment`,
            metadata: { orderId: updatedOrder.id, status: 'shipped', carrierName, trackingNumber }
          });
        } catch (errNotif: any) {
          console.error('Failed to send status update notification:', errNotif.message);
        }
      }

      return {
        order: updatedOrder,
        fulfillment
      };
    } catch (err: any) {
      if (err instanceof NotFoundException) throw err;
      console.error('Failed to fulfill order:', err.message);
      throw new BadRequestException(`Failed to fulfill order: ${err.message}`);
    }
  }

  @Get('seller-shipments')
  async getSellerShipments(@Query('orgId') orgId: string) {
    if (!orgId) {
      throw new BadRequestException('orgId is required');
    }
    try {
      const orders = await prisma.order.findMany({
        where: {
          items: {
            some: {
              product: {
                organizationId: orgId
              }
            }
          },
          fulfillment: {
            isNot: null
          }
        },
        include: {
          items: {
            include: {
              product: true
            }
          },
          fulfillment: true
        },
        orderBy: {
          updatedAt: 'desc'
        }
      });
      return orders;
    } catch (err: any) {
      console.error('Failed to fetch shipments:', err.message);
      throw new BadRequestException(`Failed to retrieve shipments: ${err.message}`);
    }
  }

  @Get('shipments/:id')
  async getShipmentDetail(@Param('id') id: string) {
    try {
      const order = await prisma.order.findFirst({
        where: {
          OR: [
            { id },
            { fulfillment: { id } },
            { fulfillment: { trackingNumber: id } }
          ]
        },
        include: {
          items: {
            include: {
              product: true
            }
          },
          fulfillment: true
        }
      });
      
      if (!order || !order.fulfillment) {
        throw new NotFoundException('Shipment not found');
      }
      return order;
    } catch (err: any) {
      if (err instanceof NotFoundException) throw err;
      console.error('Failed to fetch shipment detail:', err.message);
      throw new BadRequestException(`Failed to retrieve shipment: ${err.message}`);
    }
  }
}
