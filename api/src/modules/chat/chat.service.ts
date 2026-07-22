import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { prisma } from '../../auth';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class ChatService {
  constructor(
    @Inject(RealtimeGateway) private readonly realtimeGateway: RealtimeGateway,
    @Inject(NotificationsService) private readonly notificationsService: NotificationsService
  ) {}

  // 1. Get or create conversation
  async getOrCreateConversation(buyerId: string, organizationId: string) {
    // Verify organization exists
    const org = await prisma.organization.findUnique({
      where: { id: organizationId }
    });
    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    // Try to find existing conversation
    let conversation = await prisma.conversation.findUnique({
      where: {
        buyerId_organizationId: {
          buyerId,
          organizationId
        }
      },
      include: {
        buyer: {
          select: { id: true, name: true, image: true, email: true }
        },
        organization: {
          select: { id: true, name: true, logo: true, slug: true }
        }
      }
    });

    // If not exists, create new one
    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          buyerId,
          organizationId
        },
        include: {
          buyer: {
            select: { id: true, name: true, image: true, email: true }
          },
          organization: {
            select: { id: true, name: true, logo: true, slug: true }
          }
        }
      });
    }

    return conversation;
  }

  // 2. List conversations
  async listConversations(userId: string, orgId?: string) {
    if (orgId) {
      // Query as seller/organization staff
      return prisma.conversation.findMany({
        where: { organizationId: orgId },
        include: {
          buyer: {
            select: { id: true, name: true, image: true, email: true }
          },
          organization: {
            select: { id: true, name: true, logo: true, slug: true }
          },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1
          }
        },
        orderBy: { updatedAt: 'desc' }
      });
    } else {
      // Query as buyer
      return prisma.conversation.findMany({
        where: { buyerId: userId },
        include: {
          buyer: {
            select: { id: true, name: true, image: true, email: true }
          },
          organization: {
            select: { id: true, name: true, logo: true, slug: true }
          },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1
          }
        },
        orderBy: { updatedAt: 'desc' }
      });
    }
  }

  // 3. List messages
  async listMessages(conversationId: string) {
    return prisma.chatMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' }
    });
  }

  // 4. Send a message
  async sendMessage(senderId: string, senderType: 'BUYER' | 'SELLER', body: {
    conversationId: string;
    content?: string;
    fileUrl?: string;
    fileName?: string;
    fileType?: string;
    fileSize?: number;
  }) {
    if (!body.content && !body.fileUrl) {
      throw new BadRequestException('Message must contain text content or a file attachment');
    }

    // Load conversation to know target recipients and names
    const conversation = await prisma.conversation.findUnique({
      where: { id: body.conversationId },
      include: {
        buyer: { select: { name: true } },
        organization: { select: { name: true } }
      }
    });
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    // Save message to database
    const message = await prisma.chatMessage.create({
      data: {
        conversationId: body.conversationId,
        senderId,
        senderType,
        content: body.content || null,
        fileUrl: body.fileUrl || null,
        fileName: body.fileName || null,
        fileType: body.fileType || null,
        fileSize: body.fileSize || null,
        status: 'SENT'
      }
    });

    // Touch conversation updatedAt timestamp
    await prisma.conversation.update({
      where: { id: body.conversationId },
      data: { updatedAt: new Date() }
    });

    // Dispatch in-app notification to the counterpart
    try {
      if (senderType === 'BUYER') {
        await this.notificationsService.createNotification({
          organizationId: conversation.organizationId,
          title: `New Message from ${conversation.buyer.name || 'Buyer'}`,
          body: body.content || 'Shared an attachment',
          type: 'message',
          actionUrl: `/store/messages`,
          actionLabel: 'Reply'
        });
      } else {
        await this.notificationsService.createNotification({
          userId: conversation.buyerId,
          title: `New Message from ${conversation.organization.name || 'Seller'}`,
          body: body.content || 'Shared an attachment',
          type: 'message',
          actionUrl: `/profile/inbox`,
          actionLabel: 'Read'
        });
      }
    } catch (notifErr: any) {
      // Log notification error but do not disrupt message sending
      console.error('Failed to create message notification:', notifErr.message);
    }

    // Trigger realtime dispatch via WebSockets
    // We send it to both the conversation room and user-specific rooms to trigger badges/previews
    const eventPayload = {
      message,
      conversationId: body.conversationId,
    };

    // Broadcast message to conversation channel
    this.realtimeGateway.server.to(`conversation:${body.conversationId}`).emit('chat:message', eventPayload);

    // Also notify direct rooms
    this.realtimeGateway.sendToUser(conversation.buyerId, 'chat:message_received', eventPayload);
    this.realtimeGateway.sendToOrg(conversation.organizationId, 'chat:message_received', eventPayload);

    return message;
  }

  // 5. Mark messages as read
  async markAsRead(conversationId: string, userId: string, role: 'BUYER' | 'SELLER') {
    // Find messages in the conversation sent by the OTHER side that are not read yet
    await prisma.chatMessage.updateMany({
      where: {
        conversationId,
        senderType: role === 'BUYER' ? 'SELLER' : 'BUYER',
        status: { in: ['SENT', 'DELIVERED'] }
      },
      data: {
        status: 'READ'
      }
    });

    // Notify counterpart of read state
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId }
    });
    if (conversation) {
      const recipientId = role === 'BUYER' ? conversation.organizationId : conversation.buyerId;
      const targetRoom = role === 'BUYER' ? `org:${recipientId}` : `user:${recipientId}`;
      this.realtimeGateway.server.to(targetRoom).emit('chat:status_update', {
        conversationId,
        status: 'READ'
      });
      this.realtimeGateway.server.to(`conversation:${conversationId}`).emit('chat:status_update', {
        conversationId,
        status: 'READ'
      });
    }

    return { success: true };
  }

  // 6. Get user order history with a seller/organization
  async getBuyerOrdersWithSeller(buyerId: string, organizationId: string) {
    // Find all purchase analytics (which represent order items sold by the seller to this buyer)
    const analytics = await prisma.purchaseAnalytics.findMany({
      where: {
        buyerId,
        sellerId: organizationId
      },
      orderBy: { createdAt: 'desc' }
    });

    // Get corresponding unique Order details
    const orderIds = Array.from(new Set(analytics.map(a => a.orderId)));
    if (orderIds.length === 0) return [];

    return prisma.order.findMany({
      where: {
        id: { in: orderIds }
      },
      include: {
        items: {
          include: {
            product: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  // Get user presence state
  async getUserPresence(userId: string) {
    return prisma.userPresence.findUnique({
      where: { userId }
    });
  }

  // Get organization presence state
  async getOrganizationPresence(orgId: string) {
    const members = await prisma.member.findMany({
      where: { organizationId: orgId },
      select: { userId: true }
    });

    const userIds = members.map(m => m.userId);
    if (userIds.length === 0) {
      return { isOnline: false, lastSeen: new Date(0) };
    }

    const presences = await prisma.userPresence.findMany({
      where: { userId: { in: userIds } }
    });

    if (presences.length === 0) {
      return { isOnline: false, lastSeen: new Date(0) };
    }

    const isOnline = presences.some(p => p.isOnline);
    const lastSeen = presences.reduce((latest, p) => {
      return p.lastSeen.getTime() > latest.getTime() ? p.lastSeen : latest;
    }, new Date(0));

    return { isOnline, lastSeen };
  }
}
