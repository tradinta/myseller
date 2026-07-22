import { BaseTool, ToolDefinition } from './base.tool';
import { prisma } from '../../../auth';
import { RealtimeGateway } from '../../realtime/realtime.gateway';

function broadcastMessageRealtime(conversationId: string, buyerId: string, orgId: string, message: any) {
  try {
    const gateway = RealtimeGateway.getInstance();
    if (gateway && gateway.server) {
      const eventPayload = { message, conversationId };
      gateway.server.to(`conversation:${conversationId}`).emit('chat:message', eventPayload);
      gateway.sendToUser(buyerId, 'chat:message_received', eventPayload);
      gateway.sendToOrg(orgId, 'chat:message_received', eventPayload);
    }
  } catch (err: any) {
    console.error('Failed to emit realtime chat message:', err?.message);
  }
}

export class ListOrdersTool extends BaseTool {
  readonly requiredRole = 'support';
  readonly definition: ToolDefinition = {
    name: 'list_orders',
    description: 'Retrieve the list of customer orders for the organization storefront.',
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['pending', 'processing', 'shipped', 'cancelled', 'refunded'], description: 'Filter by order status' }
      }
    }
  };

  async execute(orgId: string, args: any) {
    const { status } = args;
    const where: any = {
      items: {
        some: {
          product: { organizationId: orgId }
        }
      }
    };
    if (status) {
      where.orderStatus = status;
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: {
          include: { product: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return orders.map(o => ({
      ...o,
      shortDisplayId: `#${o.id.slice(-6).toUpperCase()}`,
      status: o.orderStatus
    }));
  }
}

// ─── Flexible Order Search Helper ───
async function findOrdersFlexible(orgId: string, params: {
  orderId?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  productTitle?: string;
  status?: string;
}) {
  const { orderId, customerName, customerEmail, customerPhone, productTitle, status } = params;

  const orgFilter = {
    items: {
      some: {
        product: { organizationId: orgId }
      }
    }
  };

  const includeClause = {
    items: {
      include: {
        product: { select: { id: true, title: true, price: true, sku: true, organizationId: true } }
      }
    },
    user: { select: { id: true, name: true, email: true } },
    analytics: true,
    fulfillment: true,
    refundLog: true
  };

  let order: any = null;
  let candidates: any[] = [];

  // Strategy 1: Direct order ID lookup (handles #6NOGZ2, 6NOGZ2, ord-1784687560933-bon6nogz2, bon6nogz2, 1784687560933)
  if (orderId) {
    const cleanId = orderId.trim().replace(/^#/, '');

    // Try exact match first
    order = await prisma.order.findFirst({
      where: { id: cleanId, ...orgFilter },
      include: includeClause
    });

    // Try case-insensitive contains match (matches short display code 6NOGZ2 inside full CUID)
    if (!order) {
      order = await prisma.order.findFirst({
        where: {
          id: { contains: cleanId, mode: 'insensitive' },
          ...orgFilter
        },
        include: includeClause
      });
    }

    // Try matching if cleanId is split by hyphen or part of suffix
    if (!order && cleanId.includes('-')) {
      const parts = cleanId.split('-');
      const lastPart = parts[parts.length - 1];
      if (lastPart && lastPart.length >= 3) {
        order = await prisma.order.findFirst({
          where: {
            id: { contains: lastPart, mode: 'insensitive' },
            ...orgFilter
          },
          include: includeClause
        });
      }
    }
  }

  // Strategy 2: Customer name
  if (!order && customerName) {
    candidates = await prisma.order.findMany({
      where: {
        customerName: { contains: customerName, mode: 'insensitive' },
        ...(status ? { orderStatus: status } : {}),
        ...orgFilter
      },
      include: includeClause,
      orderBy: { createdAt: 'desc' },
      take: 10
    });
  }

  // Strategy 3: Customer email
  if (!order && !candidates.length && customerEmail) {
    const emailClean = customerEmail.trim().toLowerCase();
    candidates = await prisma.order.findMany({
      where: {
        OR: [
          { guestEmail: { contains: emailClean, mode: 'insensitive' } },
          { user: { email: { contains: emailClean, mode: 'insensitive' } } }
        ],
        ...(status ? { orderStatus: status } : {}),
        ...orgFilter
      },
      include: includeClause,
      orderBy: { createdAt: 'desc' },
      take: 10
    });
  }

  // Strategy 4: Phone number
  if (!order && !candidates.length && customerPhone) {
    const phoneClean = customerPhone.replace(/\s+/g, '');
    candidates = await prisma.order.findMany({
      where: {
        OR: [
          { guestPhone: { contains: phoneClean } },
          { mpesaNumber: { contains: phoneClean } }
        ],
        ...(status ? { orderStatus: status } : {}),
        ...orgFilter
      },
      include: includeClause,
      orderBy: { createdAt: 'desc' },
      take: 10
    });
  }

  // Strategy 5: Product title
  if (!order && !candidates.length && productTitle) {
    candidates = await prisma.order.findMany({
      where: {
        items: {
          some: {
            product: {
              organizationId: orgId,
              title: { contains: productTitle, mode: 'insensitive' }
            }
          }
        },
        ...(status ? { orderStatus: status } : {})
      },
      include: includeClause,
      orderBy: { createdAt: 'desc' },
      take: 10
    });
  }

  return { order, candidates };
}

function formatSingleOrderDetails(o: any) {
  const shortDisplayId = `#${o.id.slice(-6).toUpperCase()}`;
  return {
    orderId: o.id,
    shortDisplayId,
    displayTitle: `Order ${shortDisplayId} (${o.id})`,
    customerName: o.customerName,
    customerEmail: o.guestEmail || o.user?.email || 'N/A',
    customerPhone: o.guestPhone || o.mpesaNumber || 'N/A',
    deliveryAddress: o.deliveryAddress,
    orderStatus: o.orderStatus,
    paymentStatus: o.paymentStatus,
    paymentMethod: o.paymentMethod,
    totalAmount: Number(o.totalAmount),
    discountCodeUsed: o.analytics?.discountCode || null,
    items: o.items.map((i: any) => ({
      productId: i.product.id,
      productTitle: i.product.title,
      sku: i.product.sku,
      quantity: i.quantity,
      unitPrice: Number(i.price),
      totalPrice: Number(i.price) * i.quantity
    })),
    fulfillment: o.fulfillment ? {
      carrierName: o.fulfillment.carrierName,
      trackingNumber: o.fulfillment.trackingNumber,
      method: o.fulfillment.method,
      shippedAt: o.fulfillment.createdAt
    } : null,
    refundInfo: o.refundLog ? {
      amountRefunded: Number(o.refundLog.amountRefunded),
      reason: o.refundLog.reason,
      refundedAt: o.refundLog.createdAt
    } : null,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt
  };
}

// ─── Get Order Details ───
export class GetOrderDetailsTool extends BaseTool {
  readonly requiredRole = 'support';
  readonly definition: ToolDefinition = {
    name: 'get_order_details',
    description: 'Retrieve full details for a single order without pulling the full order list. Supports full order ID ("ord-1784..."), short display code ("#6NOGZ2"), customer name, email, phone, or product title.',
    parameters: {
      type: 'object',
      properties: {
        orderId: { type: 'string', description: 'Order ID or short code (e.g. "#6NOGZ2" or "ord-1784687560933-bon6nogz2")' },
        customerName: { type: 'string', description: 'Customer name' },
        customerEmail: { type: 'string', description: 'Customer email' },
        customerPhone: { type: 'string', description: 'Customer phone' },
        productTitle: { type: 'string', description: 'Product title' }
      }
    }
  };

  async execute(orgId: string, args: any) {
    const { orderId, customerName, customerEmail, customerPhone, productTitle } = args;

    if (!orderId && !customerName && !customerEmail && !customerPhone && !productTitle) {
      const recent = await prisma.order.findFirst({
        where: {
          items: {
            some: { product: { organizationId: orgId } }
          }
        },
        include: {
          items: { include: { product: true } },
          user: { select: { id: true, name: true, email: true } },
          analytics: true,
          fulfillment: true,
          refundLog: true
        },
        orderBy: { createdAt: 'desc' }
      });

      if (!recent) {
        throw new Error('No orders found for this store.');
      }
      return formatSingleOrderDetails(recent);
    }

    const { order, candidates } = await findOrdersFlexible(orgId, { orderId, customerName, customerEmail, customerPhone, productTitle });

    if (!order && candidates.length > 1) {
      return {
        needsClarification: true,
        message: `Found ${candidates.length} matching orders. Please specify which order you would like details for:`,
        matches: candidates.map(o => formatSingleOrderDetails(o))
      };
    }

    const resolvedOrder = order || (candidates.length === 1 ? candidates[0] : null);

    if (!resolvedOrder) {
      throw new Error(`No order found matching your search parameters.`);
    }

    return formatSingleOrderDetails(resolvedOrder);
  }
}

export class UpdateOrderStatusTool extends BaseTool {
  readonly requiredRole = 'support';
  readonly definition: ToolDefinition = {
    name: 'update_order_status',
    description: 'Update the fulfillment status of an order (e.g. fulfill or cancel).',
    parameters: {
      type: 'object',
      properties: {
        orderId: { type: 'string', description: 'The UUID of the order' },
        status: { type: 'string', enum: ['processing', 'shipped', 'cancelled'], description: 'Fulfillment status' }
      },
      required: ['orderId', 'status']
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { orderId, status } = args;

    const { order, candidates } = await findOrdersFlexible(orgId, { orderId });
    const resolvedOrder = order || (candidates.length === 1 ? candidates[0] : null);

    if (!resolvedOrder) {
      throw new Error(`Order ID "${orderId}" not found in your organization.`);
    }

    const updated = await prisma.order.update({
      where: { id: resolvedOrder.id },
      data: { orderStatus: status }
    });

    const shortId = `#${updated.id.slice(-6).toUpperCase()}`;

    await this.logSophiaActivity({
      userId,
      title: `Updated order ${shortId} status to ${status.toUpperCase()}`,
      icon: status === 'shipped' ? 'ph-truck' : 'ph-package'
    });

    await this.dispatchSophiaNotification({
      orgId,
      userId: resolvedOrder.userId || null,
      title: `Order ${shortId} Status Updated`,
      body: `Order ${shortId} status is now ${status.toUpperCase()}.`,
      type: 'order_status',
      actionUrl: `/orders/${updated.id}`
    });

    return {
      success: true,
      orderId: updated.id,
      shortDisplayId: shortId,
      orderStatus: updated.orderStatus,
      customerName: resolvedOrder.customerName
    };
  }
}

export class RefundOrderTool extends BaseTool {
  readonly requiredRole = 'admin'; // requires admin role
  readonly definition: ToolDefinition = {
    name: 'refund_order',
    description: 'Refund a paid order. Can look up the order by order ID, customer name, customer email, phone number, or product title. If multiple matches are found, returns them for clarification. Supports partial and full refunds.',
    parameters: {
      type: 'object',
      properties: {
        orderId: { type: 'string', description: 'Order UUID or order ID fragment (e.g. "ord-1784..." or the last 6 characters)' },
        customerName: { type: 'string', description: 'Customer name to search orders by' },
        customerEmail: { type: 'string', description: 'Customer email to search orders by' },
        customerPhone: { type: 'string', description: 'Customer phone number to search orders by' },
        productTitle: { type: 'string', description: 'Product title to find orders containing this product' },
        amount: { type: 'number', description: 'Refund amount in Kes. If omitted, refunds the full order total.' },
        reason: { type: 'string', description: 'Reason for refund' }
      }
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { orderId, customerName, customerEmail, customerPhone, productTitle, amount, reason } = args;

    // Build a flexible query to resolve the order
    let order: any = null;
    let candidates: any[] = [];

    const orgFilter = {
      items: {
        some: {
          product: { organizationId: orgId }
        }
      }
    };

    const includeClause = {
      items: {
        include: {
          product: { select: { id: true, title: true, price: true, sku: true, organizationId: true } }
        }
      },
      user: { select: { id: true, name: true, email: true } },
      refundLog: true
    };

    // Strategy 1: Direct order ID lookup (exact or fragment match)
    if (orderId) {
      // Try exact match first
      order = await prisma.order.findFirst({
        where: { id: orderId, ...orgFilter },
        include: includeClause
      });

      // Try fragment match (user might paste last 6 chars or partial ID)
      if (!order) {
        order = await prisma.order.findFirst({
          where: {
            id: { contains: orderId, mode: 'insensitive' },
            ...orgFilter
          },
          include: includeClause
        });
      }
    }

    // Strategy 2: Customer name search
    if (!order && customerName) {
      candidates = await prisma.order.findMany({
        where: {
          customerName: { contains: customerName, mode: 'insensitive' },
          paymentStatus: 'paid',
          ...orgFilter
        },
        include: includeClause,
        orderBy: { createdAt: 'desc' },
        take: 10
      });
    }

    // Strategy 3: Customer email search
    if (!order && !candidates.length && customerEmail) {
      const emailClean = customerEmail.trim().toLowerCase();
      // Check both guest email and registered user email
      candidates = await prisma.order.findMany({
        where: {
          OR: [
            { guestEmail: { contains: emailClean, mode: 'insensitive' } },
            { user: { email: { contains: emailClean, mode: 'insensitive' } } }
          ],
          paymentStatus: 'paid',
          ...orgFilter
        },
        include: includeClause,
        orderBy: { createdAt: 'desc' },
        take: 10
      });
    }

    // Strategy 4: Phone number search
    if (!order && !candidates.length && customerPhone) {
      const phoneClean = customerPhone.replace(/\s+/g, '');
      candidates = await prisma.order.findMany({
        where: {
          OR: [
            { guestPhone: { contains: phoneClean } },
            { mpesaNumber: { contains: phoneClean } }
          ],
          paymentStatus: 'paid',
          ...orgFilter
        },
        include: includeClause,
        orderBy: { createdAt: 'desc' },
        take: 10
      });
    }

    // Strategy 5: Product title search — find orders containing a specific product
    if (!order && !candidates.length && productTitle) {
      candidates = await prisma.order.findMany({
        where: {
          items: {
            some: {
              product: {
                organizationId: orgId,
                title: { contains: productTitle, mode: 'insensitive' }
              }
            }
          },
          paymentStatus: 'paid'
        },
        include: includeClause,
        orderBy: { createdAt: 'desc' },
        take: 10
      });
    }

    // If multiple candidates found, return them for clarification
    if (!order && candidates.length > 1) {
      return {
        needsClarification: true,
        message: `Found ${candidates.length} matching paid orders. Please specify which one to refund.`,
        matches: candidates.map(o => ({
          orderId: o.id,
          customerName: o.customerName,
          email: o.guestEmail || o.user?.email || null,
          totalAmount: Number(o.totalAmount),
          orderStatus: o.orderStatus,
          paymentStatus: o.paymentStatus,
          items: o.items.map((i: any) => `${i.product.title} x${i.quantity}`).join(', '),
          createdAt: o.createdAt
        }))
      };
    }

    // Single candidate resolved
    if (!order && candidates.length === 1) {
      order = candidates[0];
    }

    // Last resort: no search criteria provided at all — fetch most recent paid order
    if (!order && !orderId && !customerName && !customerEmail && !customerPhone && !productTitle) {
      order = await prisma.order.findFirst({
        where: {
          paymentStatus: 'paid',
          orderStatus: { not: 'refunded' },
          ...orgFilter
        },
        include: includeClause,
        orderBy: { createdAt: 'desc' }
      });
    }

    if (!order) {
      throw new Error('No matching order found. Try providing an order ID, customer name, email, phone, or product title.');
    }

    if (order.paymentStatus === 'refunded') {
      throw new Error(`Order "${order.id}" (${order.customerName}) has already been refunded.`);
    }

    if (order.paymentStatus !== 'paid') {
      throw new Error(`Order "${order.id}" has payment status "${order.paymentStatus}" — only paid orders can be refunded.`);
    }

    // Determine refund amount
    const refundAmount = amount !== undefined ? Number(amount) : Number(order.totalAmount);
    const isPartial = refundAmount < Number(order.totalAmount);

    // Execute refund
    const updatedOrder = await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'refunded',
        orderStatus: 'refunded'
      },
      include: {
        items: {
          include: {
            product: { select: { id: true, title: true, price: true } }
          }
        }
      }
    });

    // Write refund log
    await prisma.refundLog.create({
      data: {
        orderId: order.id,
        amountRefunded: refundAmount,
        reason: reason || 'Sophia AI initiated refund',
        refundedByUserId: userId || 'assistant'
      }
    });

    // Log activity
    if (userId && userId !== 'assistant') {
      await prisma.activityLog.create({
        data: {
          userId,
          title: `Refunded order #${order.id.slice(-6).toUpperCase()} — Kes ${refundAmount.toLocaleString()}`,
          device: 'Sophia AI Assistant',
          ipAddress: '127.0.0.1',
          type: 'warning',
          icon: 'ph-arrow-counter-clockwise'
        }
      });
    }

    // Notify buyer
    if (order.userId) {
      try {
        await prisma.notification.create({
          data: {
            userId: order.userId,
            title: 'Refund Processed',
            body: `Your order #${order.id.slice(-6).toUpperCase()} has been refunded (Kes ${refundAmount.toLocaleString()}).${reason ? ` Reason: ${reason}` : ''}`,
            type: 'order_status',
            actionUrl: '/profile/orders',
            actionLabel: 'View Orders',
            metadata: { orderId: order.id, refundAmount }
          }
        });
      } catch {}
    }

    return {
      success: true,
      orderId: updatedOrder.id,
      customerName: order.customerName,
      customerEmail: order.guestEmail || order.user?.email || null,
      orderTotal: Number(order.totalAmount),
      refundAmount,
      isPartialRefund: isPartial,
      reason: reason || 'Sophia AI initiated refund',
      paymentStatus: updatedOrder.paymentStatus,
      orderStatus: updatedOrder.orderStatus,
      items: updatedOrder.items.map((i: any) => ({
        product: i.product.title,
        quantity: i.quantity,
        unitPrice: Number(i.price)
      })),
      createdAt: order.createdAt
    };
  }
}

export class ReplyToMessageTool extends BaseTool {
  readonly requiredRole = 'support';
  readonly definition: ToolDefinition = {
    name: 'reply_to_message',
    description: 'Reply to customer inquiry / chat conversation in the support inbox.',
    parameters: {
      type: 'object',
      properties: {
        conversationId: { type: 'string', description: 'Conversation UUID, buyer ID, or customer name/email' },
        content: { type: 'string', description: 'Message body' }
      },
      required: ['content']
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { conversationId, content } = args;
    const conversation = await resolveConversation(conversationId, orgId);
    if (!conversation) {
      throw new Error('Conversation not found for this organization.');
    }

    const targetConvId = conversation.id;

    const message = await prisma.chatMessage.create({
      data: {
        conversationId: targetConvId,
        senderId: userId || 'assistant',
        senderType: 'SELLER',
        content
      }
    });

    await prisma.conversation.update({
      where: { id: targetConvId },
      data: { updatedAt: new Date() }
    });

    // Broadcast realtime WebSocket events
    broadcastMessageRealtime(targetConvId, conversation.buyerId, orgId, message);

    await this.logSophiaActivity({ userId, title: 'Replied to customer chat message', icon: 'ph-chat-circle' });

    return message;
  }
}

// ─── List Product Reviews & Ratings ───
export class ListProductReviewsTool extends BaseTool {
  readonly requiredRole = 'support';
  readonly definition: ToolDefinition = {
    name: 'list_product_reviews',
    description: 'List all product ratings and reviews for the store. Shows per-product rating totals (average, count, breakdown by star) and individual review details (reviewer name, comment, rating, images, reply status, date).',
    parameters: {
      type: 'object',
      properties: {
        productId: { type: 'string', description: 'Optional product ID or title to filter reviews for a specific product' },
        status: { type: 'string', enum: ['all', 'requires_reply', 'replied', 'flagged'], description: 'Filter by review status. Default: all' }
      }
    }
  };

  async execute(orgId: string, args: any) {
    const { productId, status } = args;
    const where: any = { product: { organizationId: orgId } };

    if (status && status !== 'all') {
      where.status = status;
    }

    // If productId provided, resolve by ID or title
    if (productId) {
      const product = await prisma.product.findFirst({
        where: {
          organizationId: orgId,
          OR: [
            { id: productId },
            { title: { contains: productId, mode: 'insensitive' } },
            { sku: productId }
          ]
        }
      });
      if (product) {
        where.productId = product.id;
      }
    }

    const reviews = await prisma.review.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, image: true } },
        product: { select: { id: true, title: true, price: true, sku: true } },
        reactions: true
      },
      orderBy: { createdAt: 'desc' }
    });

    // Build per-product rating summaries
    const productMap = new Map<string, { title: string; sku: string; ratings: number[]; reviewCount: number }>();
    for (const r of reviews) {
      const pid = r.product.id;
      if (!productMap.has(pid)) {
        productMap.set(pid, { title: r.product.title, sku: r.product.sku || '', ratings: [], reviewCount: 0 });
      }
      const entry = productMap.get(pid)!;
      entry.ratings.push(r.rating);
      entry.reviewCount++;
    }

    const productSummaries = Array.from(productMap.entries()).map(([pid, data]) => {
      const avg = data.ratings.length > 0 ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length : 0;
      const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Record<number, number>;
      for (const r of data.ratings) breakdown[r]++;
      return {
        productId: pid,
        productTitle: data.title,
        sku: data.sku,
        totalReviews: data.reviewCount,
        averageRating: parseFloat(avg.toFixed(1)),
        breakdown
      };
    });

    const reviewsList = reviews.map(r => ({
      reviewId: r.id,
      productId: r.product.id,
      productTitle: r.product.title,
      rating: r.rating,
      comment: r.comment,
      imageUrl: r.imageUrl,
      isVerified: r.isVerified,
      purchaseDetails: r.purchaseDetails,
      reviewerName: r.user?.name || 'Anonymous',
      reviewerEmail: r.user?.email || null,
      reviewerId: r.user?.id || r.userId,
      likes: r.reactions.filter(rx => rx.type === 'LIKE').length,
      dislikes: r.reactions.filter(rx => rx.type === 'DISLIKE').length,
      status: r.status,
      replyComment: r.replyComment,
      replyCreatedAt: r.replyCreatedAt,
      createdAt: r.createdAt
    }));

    return {
      totalReviews: reviews.length,
      productSummaries,
      reviews: reviewsList
    };
  }
}

// ─── Reply to Review (Enhanced) ───
export class ReplyToReviewTool extends BaseTool {
  readonly requiredRole = 'support';
  readonly definition: ToolDefinition = {
    name: 'reply_to_review',
    description: 'Reply to a product rating review left by a customer. Sets the reply text and marks the review as replied.',
    parameters: {
      type: 'object',
      properties: {
        reviewId: { type: 'string', description: 'Review UUID' },
        replyComment: { type: 'string', description: 'Reply text' }
      },
      required: ['reviewId', 'replyComment']
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { reviewId, replyComment } = args;
    const review = await prisma.review.findFirst({
      where: {
        id: reviewId,
        product: { organizationId: orgId }
      },
      include: {
        user: { select: { id: true, name: true } },
        product: { select: { id: true, title: true } }
      }
    });
    if (!review) {
      throw new Error(`Review ID "${reviewId}" not found for this storefront.`);
    }

    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: {
        replyComment,
        replyCreatedAt: new Date(),
        status: 'replied'
      }
    });

    await this.logSophiaActivity({ userId, title: `Replied to buyer review from ${review.user?.name || 'Customer'}`, icon: 'ph-chat-text' });

    // Notify the reviewer
    if (review.user?.id) {
      try {
        await prisma.notification.create({
          data: {
            userId: review.user.id,
            title: 'Your review got a reply',
            body: `The seller replied to your review on "${review.product.title}": "${replyComment.substring(0, 80)}..."`,
            type: 'reply',
            actionUrl: `/product/${review.product.id}`,
            actionLabel: 'View Reply',
            metadata: { reviewId, productId: review.product.id }
          }
        });
      } catch {}
    }

    return {
      success: true,
      reviewId: updated.id,
      status: updated.status,
      replyComment: updated.replyComment,
      replyCreatedAt: updated.replyCreatedAt,
      reviewerName: review.user?.name || 'Anonymous',
      productTitle: review.product.title
    };
  }
}

// ─── Get Reviewer Details & Purchase History ───
export class GetReviewerDetailsTool extends BaseTool {
  readonly requiredRole = 'support';
  readonly definition: ToolDefinition = {
    name: 'get_reviewer_details',
    description: 'Get full details about a reviewer: their profile, what they bought from your store, order details (status, total, items, delivery address), and all their reviews on your products.',
    parameters: {
      type: 'object',
      properties: {
        reviewId: { type: 'string', description: 'Review UUID to look up the reviewer from' },
        reviewerId: { type: 'string', description: 'Direct user ID of the reviewer (alternative to reviewId)' }
      }
    }
  };

  async execute(orgId: string, args: any) {
    const { reviewId, reviewerId } = args;

    let userId = reviewerId;

    // Resolve userId from reviewId if needed
    if (!userId && reviewId) {
      const review = await prisma.review.findFirst({
        where: { id: reviewId, product: { organizationId: orgId } }
      });
      if (!review) {
        throw new Error(`Review ID "${reviewId}" not found for this store.`);
      }
      userId = review.userId;
    }

    if (!userId) {
      throw new Error('Provide either a reviewId or reviewerId.');
    }

    // Get user profile
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, image: true, createdAt: true }
    });

    if (!user) {
      throw new Error(`User not found.`);
    }

    // Get online presence
    const presence = await prisma.userPresence.findUnique({
      where: { userId }
    }).catch(() => null);

    // Get all orders from this user that contain products from this org
    const orders = await prisma.order.findMany({
      where: {
        userId,
        items: {
          some: {
            product: { organizationId: orgId }
          }
        }
      },
      include: {
        items: {
          include: {
            product: { select: { id: true, title: true, price: true, sku: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 20
    });

    // Get all reviews this user left on this org's products
    const reviews = await prisma.review.findMany({
      where: {
        userId,
        product: { organizationId: orgId }
      },
      include: {
        product: { select: { id: true, title: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return {
      reviewer: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        memberSince: user.createdAt,
        isOnline: presence?.isOnline || false,
        lastSeen: presence?.lastSeen || null
      },
      orders: orders.map(o => ({
        orderId: o.id,
        orderStatus: o.orderStatus,
        paymentStatus: o.paymentStatus,
        totalAmount: Number(o.totalAmount),
        deliveryAddress: o.deliveryAddress,
        createdAt: o.createdAt,
        items: o.items.map(item => ({
          productId: item.product.id,
          productTitle: item.product.title,
          sku: item.product.sku,
          quantity: item.quantity,
          unitPrice: Number(item.price)
        }))
      })),
      reviews: reviews.map(r => ({
        reviewId: r.id,
        productId: r.product.id,
        productTitle: r.product.title,
        rating: r.rating,
        comment: r.comment,
        imageUrl: r.imageUrl,
        status: r.status,
        replyComment: r.replyComment,
        createdAt: r.createdAt
      })),
      totalOrders: orders.length,
      totalReviews: reviews.length,
      totalSpent: orders.reduce((sum, o) => sum + Number(o.totalAmount), 0)
    };
  }
}

// ─── Start Chat With Reviewer ───
export class StartChatWithReviewerTool extends BaseTool {
  readonly requiredRole = 'support';
  readonly definition: ToolDefinition = {
    name: 'start_chat_with_reviewer',
    description: 'Start a direct chat conversation with a customer who left a review. Creates or finds the existing conversation and sends an opening message.',
    parameters: {
      type: 'object',
      properties: {
        reviewId: { type: 'string', description: 'Review UUID to identify the reviewer' },
        reviewerId: { type: 'string', description: 'Direct user ID of the reviewer (alternative to reviewId)' },
        message: { type: 'string', description: 'The opening message to send to the reviewer' }
      },
      required: ['message']
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { reviewId, reviewerId, message } = args;

    let buyerId = reviewerId;

    // Resolve buyerId from reviewId if needed
    if (!buyerId && reviewId) {
      const review = await prisma.review.findFirst({
        where: { id: reviewId, product: { organizationId: orgId } },
        include: { user: { select: { id: true, name: true } }, product: { select: { title: true } } }
      });
      if (!review) {
        throw new Error(`Review ID "${reviewId}" not found for this store.`);
      }
      buyerId = review.userId;
    }

    if (!buyerId) {
      throw new Error('Provide either a reviewId or reviewerId.');
    }

    // Find or create conversation
    let conversation = await prisma.conversation.findFirst({
      where: {
        buyerId,
        organizationId: orgId
      }
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          buyerId,
          organizationId: orgId
        }
      });
    }

    // Send the message
    const chatMessage = await prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        senderId: userId || 'assistant',
        senderType: 'SELLER',
        content: message
      }
    });

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() }
    });

    // Broadcast realtime
    broadcastMessageRealtime(conversation.id, buyerId, orgId, chatMessage);

    // Notify the customer
    try {
      await prisma.notification.create({
        data: {
          userId: buyerId,
          title: 'New message from seller',
          body: message.substring(0, 100),
          type: 'reply',
          actionUrl: '/profile?tab=inbox',
          actionLabel: 'Open Chat',
          metadata: { conversationId: conversation.id }
        }
      });
    } catch {}

    await this.logSophiaActivity({ userId, title: 'Started direct chat thread with customer', icon: 'ph-chat-circle-dots' });

    return {
      success: true,
      conversationId: conversation.id,
      messageId: chatMessage.id,
      buyerId,
      content: chatMessage.content,
      createdAt: chatMessage.createdAt
    };
  }
}

export class SearchInfluencersTool extends BaseTool {
  readonly requiredRole = 'support';
  readonly definition: ToolDefinition = {
    name: 'search_influencers',
    description: 'Look up micro-influencers and affiliates to collaborate with.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search keywords or social handle' }
      }
    }
  };

  async execute(orgId: string, args: any) {
    const { query } = args;
    const searchVal = (query || '').trim().toLowerCase().replace('@', '');

    return prisma.influencerProfile.findMany({
      where: {
        username: { contains: searchVal, mode: 'insensitive' }
      },
      take: 10,
      include: {
        user: {
          select: { name: true, image: true }
        }
      }
    });
  }
}

export class InviteInfluencerTool extends BaseTool {
  readonly requiredRole = 'operations';
  readonly definition: ToolDefinition = {
    name: 'invite_influencer',
    description: 'Send a partnership/campaign invitation with a promo code to an influencer. Supports configuring buyer discount and influencer reward commission/payout fee.',
    parameters: {
      type: 'object',
      properties: {
        influencerUsername: { type: 'string', description: 'Influencer username' },
        codeName: { type: 'string', description: 'Promo code name (e.g. SONY5)' },
        discountType: { type: 'string', enum: ['PERCENTAGE', 'FLAT'], description: 'Buyer discount type: PERCENTAGE or FLAT' },
        discountValue: { type: 'number', description: 'Buyer discount value (e.g. 500 for 500 Kes flat or 10 for 10%)' },
        payoutType: { type: 'string', enum: ['PERCENTAGE', 'FLAT'], description: 'Influencer reward payout type: PERCENTAGE (commission) or FLAT' },
        payoutValue: { type: 'number', description: 'Influencer reward value (e.g. 10 for 10% commission or 300 for 300 Kes per sale)' }
      },
      required: ['influencerUsername', 'codeName']
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { influencerUsername, codeName, discountType, discountValue, payoutType, payoutValue } = args;
    const cleaned = influencerUsername.trim().toLowerCase().replace('@', '');
    const profile = await prisma.influencerProfile.findUnique({
      where: { username: cleaned }
    });
    if (!profile) {
      throw new Error(`Influencer @${cleaned} not found.`);
    }

    const normCode = codeName.trim().toUpperCase();

    // Find existing promotion record if available
    const existingPromo = await prisma.promotion.findFirst({
      where: { organizationId: orgId, code: normCode }
    });

    let finalDiscountType = discountType || (existingPromo ? existingPromo.discountType : 'PERCENTAGE');
    let finalDiscountValue = discountValue !== undefined ? Number(discountValue) : (existingPromo ? Number(existingPromo.discountValue) : 0);
    
    // Auto-infer FLAT if discountValue > 100 (e.g. 500 Kes)
    if (finalDiscountValue > 100) {
      finalDiscountType = 'FLAT';
    }

    let finalPayoutType = payoutType || (existingPromo ? existingPromo.payoutType : 'PERCENTAGE');
    let finalPayoutValue = payoutValue !== undefined ? Number(payoutValue) : (existingPromo ? Number(existingPromo.payoutValue) : 10);

    // Update promotion record with influencer association and payout parameters if promo exists
    if (existingPromo) {
      await prisma.promotion.update({
        where: { id: existingPromo.id },
        data: {
          influencerId: profile.id,
          discountType: finalDiscountType,
          discountValue: finalDiscountValue,
          payoutType: finalPayoutType,
          payoutValue: finalPayoutValue
        }
      });
    }

    // Find organization name
    const org = await prisma.organization.findUnique({
      where: { id: orgId },
      select: { name: true }
    });

    // Create notification for influencer
    try {
      await prisma.notification.create({
        data: {
          userId: profile.userId,
          organizationId: orgId,
          title: `New Campaign Invite from ${org?.name || 'Storefront'}`,
          body: `You have been invited to promote ${normCode} (${finalDiscountType === 'PERCENTAGE' ? `${finalDiscountValue}% Off` : `Kes ${finalDiscountValue} Off`}).`,
          type: 'campaign_invite',
          actionUrl: '/profile?tab=influencer',
          actionLabel: 'Review Offer',
          metadata: { codeName: normCode, organizationId: orgId }
        }
      });
    } catch {}

    await this.logSophiaActivity({ userId, title: `Invited influencer @${cleaned} (Promo Code: ${normCode})`, icon: 'ph-megaphone' });

    const existingInvite = await prisma.influencerInvite.findFirst({
      where: { organizationId: orgId, influencerId: profile.id, codeName: normCode }
    });

    if (existingInvite) {
      return prisma.influencerInvite.update({
        where: { id: existingInvite.id },
        data: {
          discountType: finalDiscountType,
          discountValue: finalDiscountValue,
          payoutType: finalPayoutType,
          payoutValue: finalPayoutValue,
          status: 'PENDING'
        }
      });
    }

    return prisma.influencerInvite.create({
      data: {
        organizationId: orgId,
        influencerId: profile.id,
        codeName: normCode,
        discountType: finalDiscountType,
        discountValue: finalDiscountValue,
        payoutType: finalPayoutType,
        payoutValue: finalPayoutValue,
        scope: existingPromo ? existingPromo.scope : 'ALL',
        status: 'PENDING'
      }
    });
  }
}

// ─── List Customer Conversations (Inbox) ───
export class ListConversationsTool extends BaseTool {
  readonly requiredRole = 'support';
  readonly definition: ToolDefinition = {
    name: 'list_conversations',
    description: 'Browse and list customer support chat conversations from the store inbox (http://localhost:3002/store/messages). Filter by unreplied, open, or recent status.',
    parameters: {
      type: 'object',
      properties: {
        filter: { type: 'string', enum: ['all', 'unreplied', 'recent'], description: 'Filter conversations: unreplied (pending buyer messages), recent, or all' },
        search: { type: 'string', description: 'Search term for customer name, email, or message content' }
      }
    }
  };

  async execute(orgId: string, args: any) {
    const { filter = 'all', search } = args;

    const conversations = await prisma.conversation.findMany({
      where: { organizationId: orgId },
      include: {
        buyer: {
          select: { id: true, name: true, email: true, image: true }
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      },
      orderBy: { updatedAt: 'desc' },
      take: 30
    });

    const formatted = conversations.map(c => {
      const lastMsg = c.messages[0] || null;
      const isUnreplied = lastMsg ? lastMsg.senderType === 'BUYER' : false;
      return {
        conversationId: c.id,
        buyerId: c.buyerId,
        buyerName: c.buyer?.name || 'Customer',
        buyerEmail: c.buyer?.email || 'N/A',
        buyerAvatar: c.buyer?.image || null,
        isUnreplied,
        lastMessage: lastMsg ? {
          content: lastMsg.content,
          senderType: lastMsg.senderType,
          fileUrl: lastMsg.fileUrl,
          createdAt: lastMsg.createdAt
        } : null,
        updatedAt: c.updatedAt
      };
    });

    if (filter === 'unreplied') {
      return formatted.filter(c => c.isUnreplied);
    }

    if (search) {
      const q = search.toLowerCase();
      return formatted.filter(c => 
        c.buyerName.toLowerCase().includes(q) || 
        c.buyerEmail.toLowerCase().includes(q) ||
        (c.lastMessage?.content || '').toLowerCase().includes(q)
      );
    }

    return formatted;
  }
}

// ─── Get Detailed Customer History (10 Messages, Last Seen, Orders) ───
export class GetCustomerHistoryTool extends BaseTool {
  readonly requiredRole = 'support';
  readonly definition: ToolDefinition = {
    name: 'get_customer_history',
    description: 'Fetch complete history for a specific customer: their last 10 chat messages, attached images/files, online presence & last seen time, and all past order records with items & delivery details.',
    parameters: {
      type: 'object',
      properties: {
        conversationId: { type: 'string', description: 'Conversation UUID' },
        buyerId: { type: 'string', description: 'Customer / Buyer User UUID' },
        searchQuery: { type: 'string', description: 'Customer email or name if ID is unknown' }
      }
    }
  };

  async execute(orgId: string, args: any) {
    const { conversationId, buyerId, searchQuery } = args;

    let targetConv: any = null;

    if (conversationId) {
      targetConv = await prisma.conversation.findUnique({
        where: { id: conversationId },
        include: { buyer: { select: { id: true, name: true, email: true, image: true } } }
      });
    }

    if (!targetConv && (buyerId || searchQuery)) {
      const targetBuyerId = buyerId || (await prisma.user.findFirst({
        where: {
          OR: [
            { email: { contains: searchQuery, mode: 'insensitive' } },
            { name: { contains: searchQuery, mode: 'insensitive' } }
          ]
        },
        select: { id: true }
      }))?.id;

      if (targetBuyerId) {
        targetConv = await prisma.conversation.findFirst({
          where: { organizationId: orgId, buyerId: targetBuyerId },
          include: { buyer: { select: { id: true, name: true, email: true, image: true } } }
        });
      }
    }

    if (!targetConv) {
      throw new Error(`Customer conversation not found for provided query.`);
    }

    const resolvedBuyerId = targetConv.buyerId;

    // Fetch user presence & last seen
    const presence = await prisma.userPresence.findUnique({
      where: { userId: resolvedBuyerId }
    });

    // Fetch last 10 chat messages
    const messages = await prisma.chatMessage.findMany({
      where: { conversationId: targetConv.id },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    // Fetch buyer's orders for this storefront
    const orders = await prisma.order.findMany({
      where: {
        userId: resolvedBuyerId,
        items: {
          some: {
            product: { organizationId: orgId }
          }
        }
      },
      include: {
        items: {
          include: { product: { select: { title: true, sku: true, price: true } } }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return {
      conversationId: targetConv.id,
      customer: {
        id: targetConv.buyer?.id,
        name: targetConv.buyer?.name || 'Customer',
        email: targetConv.buyer?.email || 'N/A',
        avatar: targetConv.buyer?.image || null,
        isOnline: presence ? presence.isOnline : false,
        lastSeen: presence ? presence.lastSeen : targetConv.updatedAt
      },
      last10Messages: messages.reverse().map(m => ({
        id: m.id,
        senderType: m.senderType,
        content: m.content,
        fileUrl: m.fileUrl,
        fileName: m.fileName,
        fileType: m.fileType,
        createdAt: m.createdAt
      })),
      orders: orders.map(o => ({
        orderId: o.id,
        orderStatus: o.orderStatus,
        paymentStatus: o.paymentStatus,
        totalAmountKes: Number(o.totalAmount),
        deliveryAddress: o.deliveryAddress,
        createdAt: o.createdAt,
        items: o.items.map(i => ({
          productTitle: i.product?.title || 'Product',
          sku: i.product?.sku || '',
          priceKes: Number(i.price),
          quantity: i.quantity
        }))
      }))
    };
  }
}

// ─── Conversation Resolver Helper ───
async function resolveConversation(conversationId: string, orgId: string) {
  if (!conversationId && !orgId) return null;

  // 1. Exact ID match for this organization
  let conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, organizationId: orgId }
  });

  // 2. Search by buyer ID, name, email, or partial ID for this organization
  if (!conversation && conversationId) {
    conversation = await prisma.conversation.findFirst({
      where: {
        organizationId: orgId,
        OR: [
          { id: { contains: conversationId, mode: 'insensitive' } },
          { buyerId: conversationId },
          { buyer: { email: { contains: conversationId, mode: 'insensitive' } } },
          { buyer: { name: { contains: conversationId, mode: 'insensitive' } } }
        ]
      },
      orderBy: { updatedAt: 'desc' }
    });
  }

  // 3. Fallback: Search globally by ID, buyerId, email, or name and associate with orgId if needed
  if (!conversation && conversationId) {
    conversation = await prisma.conversation.findFirst({
      where: {
        OR: [
          { id: conversationId },
          { id: { contains: conversationId, mode: 'insensitive' } },
          { buyerId: conversationId },
          { buyer: { email: { contains: conversationId, mode: 'insensitive' } } },
          { buyer: { name: { contains: conversationId, mode: 'insensitive' } } }
        ]
      },
      orderBy: { updatedAt: 'desc' }
    });

    if (conversation && !conversation.organizationId) {
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { organizationId: orgId }
      });
      conversation.organizationId = orgId;
    }
  }

  // 4. Ultimate Fallback: Most recent conversation in organization
  if (!conversation) {
    conversation = await prisma.conversation.findFirst({
      where: { organizationId: orgId },
      orderBy: { updatedAt: 'desc' }
    });
  }

  return conversation;
}

// ─── Reply To Customer (With Image Attachment Support) ───
export class ReplyToCustomerTool extends BaseTool {
  readonly requiredRole = 'support';
  readonly definition: ToolDefinition = {
    name: 'reply_to_customer',
    description: 'Send a reply message directly to a customer in their support chat thread. Supports sending text content and optional image/file attachment URLs.',
    parameters: {
      type: 'object',
      properties: {
        conversationId: { type: 'string', description: 'Conversation UUID, buyer ID, or customer name/email' },
        content: { type: 'string', description: 'Message body' },
        fileUrl: { type: 'string', description: 'Optional image or attachment URL' }
      },
      required: ['content']
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { conversationId, content, fileUrl } = args;
    const conversation = await resolveConversation(conversationId, orgId);

    if (!conversation) {
      throw new Error('Conversation not found for this organization.');
    }

    const targetConvId = conversation.id;

    const message = await prisma.chatMessage.create({
      data: {
        conversationId: targetConvId,
        senderId: userId || 'assistant',
        senderType: 'SELLER',
        content,
        fileUrl: fileUrl || null
      }
    });

    await prisma.conversation.update({
      where: { id: targetConvId },
      data: { updatedAt: new Date() }
    });

    // Notify customer
    try {
      await prisma.notification.create({
        data: {
          userId: conversation.buyerId,
          organizationId: orgId,
          title: `New Support Reply`,
          body: content.substring(0, 100),
          type: 'reply',
          actionUrl: '/profile?tab=inbox',
          actionLabel: 'View Message',
          metadata: { conversationId: targetConvId }
        }
      });
    } catch {}

    // Broadcast realtime WebSocket events
    broadcastMessageRealtime(targetConvId, conversation.buyerId, orgId, message);

    await this.logSophiaActivity({ userId, title: 'Replied to customer support inquiry', icon: 'ph-chat-circle' });

    return {
      success: true,
      messageId: message.id,
      conversationId: targetConvId,
      content: message.content,
      createdAt: message.createdAt
    };
  }
}

// ─── Mark Conversation Resolved / Closed ───
export class MarkConversationResolvedTool extends BaseTool {
  readonly requiredRole = 'support';
  readonly definition: ToolDefinition = {
    name: 'mark_conversation_resolved',
    description: 'Mark a customer support conversation as resolved or closed.',
    parameters: {
      type: 'object',
      properties: {
        conversationId: { type: 'string', description: 'Conversation UUID, buyer ID, or customer name/email' },
        resolved: { type: 'boolean', description: 'True to resolve/close, false to reopen' },
        resolutionNote: { type: 'string', description: 'Optional resolution summary note' }
      }
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { conversationId, resolved = true, resolutionNote } = args;
    const conversation = await resolveConversation(conversationId, orgId);

    if (!conversation) {
      throw new Error('Conversation not found for this organization.');
    }

    const targetConvId = conversation.id;

    const noteText = resolutionNote ? ` (${resolutionNote})` : '';
    const statusText = resolved ? `[Sophia Support] Ticket marked as resolved.${noteText}` : `[Sophia Support] Ticket reopened.`;

    const systemMsg = await prisma.chatMessage.create({
      data: {
        conversationId: targetConvId,
        senderId: userId || 'assistant',
        senderType: 'SELLER',
        content: statusText
      }
    });

    await prisma.conversation.update({
      where: { id: targetConvId },
      data: { updatedAt: new Date() }
    });

    // Broadcast realtime WebSocket events
    broadcastMessageRealtime(targetConvId, conversation.buyerId, orgId, systemMsg);

    return {
      success: true,
      conversationId: targetConvId,
      status: resolved ? 'RESOLVED' : 'OPEN',
      note: statusText
    };
  }
}
