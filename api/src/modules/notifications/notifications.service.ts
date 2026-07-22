import { Injectable, Logger, Inject } from '@nestjs/common';
import { prisma } from '../../auth';
import { RealtimeGateway } from '../realtime/realtime.gateway';

export interface NotificationPayload {
  title: string;
  body: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
  emailSubject?: string;
  emailHtml?: string;
  smsMessage?: string;
  whatsappMessage?: string;
}

export type NotificationChannel = 'inapp' | 'email' | 'sms' | 'whatsapp';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @Inject(RealtimeGateway) private readonly realtimeGateway: RealtimeGateway
  ) {}

  /**
   * Creates a notification in the database and broadcasts it over WebSockets.
   */
  async createNotification(data: {
    userId?: string | null;
    organizationId?: string | null;
    title: string;
    body: string;
    type: string; // "purchase", "rating", "reply", "campaign_accept", "invite_receive", "code_use", "order_status", "system", "message"
    actionUrl?: string | null;
    actionLabel?: string | null;
    metadata?: any;
  }) {
    try {
      const notif = await prisma.notification.create({
        data: {
          userId: data.userId || null,
          organizationId: data.organizationId || null,
          title: data.title,
          body: data.body,
          type: data.type,
          actionUrl: data.actionUrl || null,
          actionLabel: data.actionLabel || null,
          metadata: data.metadata || {},
        },
      });

      // Emit live via WebSocket
      if (data.userId) {
        this.realtimeGateway.sendToUser(data.userId, 'notification:received', notif);
      }
      if (data.organizationId) {
        this.realtimeGateway.sendToOrg(data.organizationId, 'notification:received', notif);
      }

      this.logger.log(`Created and dispatched rich notification: "${data.title}"`);
      return notif;
    } catch (e: any) {
      this.logger.error(`Failed to create notification: ${e.message}`);
      throw e;
    }
  }

  /**
   * Dispatches a multi-channel notification (calls createNotification for inapp)
   */
  async sendNotification(
    userId: string,
    channels: NotificationChannel[],
    payload: NotificationPayload
  ): Promise<{ success: boolean; dispatchedChannels: string[] }> {
    const dispatchedChannels: string[] = [];

    let user: any = null;
    try {
      user = await prisma.user.findUnique({ where: { id: userId } });
    } catch (e) {
      this.logger.warn(`Could not resolve user details for ${userId} from database.`);
    }

    for (const channel of channels) {
      try {
        switch (channel) {
          case 'inapp':
            await this.createNotification({
              userId,
              title: payload.title,
              body: payload.body,
              type: payload.metadata?.type || 'system',
              actionUrl: payload.actionUrl,
              metadata: payload.metadata
            });
            dispatchedChannels.push('inapp');
            break;
          case 'email':
            const emailTarget = user?.email || payload.metadata?.email;
            if (emailTarget) {
              await this.sendEmail(emailTarget, payload);
              dispatchedChannels.push('email');
            }
            break;
          case 'sms':
            const smsTarget = user?.phoneNumber || payload.metadata?.phoneNumber;
            if (smsTarget) {
              await this.sendSms(smsTarget, payload);
              dispatchedChannels.push('sms');
            }
            break;
          case 'whatsapp':
            const whatsappTarget = user?.phoneNumber || payload.metadata?.phoneNumber;
            if (whatsappTarget) {
              await this.sendWhatsApp(whatsappTarget, payload);
              dispatchedChannels.push('whatsapp');
            }
            break;
        }
      } catch (err: any) {
        this.logger.error(`Failed to send notification via ${channel} to ${userId}: ${err.message}`);
      }
    }

    return { success: true, dispatchedChannels };
  }

  /**
   * Retrieve active (unarchived) notifications for a user or organization.
   */
  async getNotifications(userId?: string, organizationId?: string, filter?: string, status?: string) {
    const where: any = { isArchived: false };

    if (userId && organizationId) {
      where.OR = [
        { userId, organizationId: null },
        { organizationId }
      ];
    } else if (userId) {
      where.userId = userId;
      where.organizationId = null;
    } else if (organizationId) {
      where.organizationId = organizationId;
    } else {
      return [];
    }

    if (filter && filter !== 'All') {
      if (filter === 'Messages') {
        where.type = 'message';
      } else if (filter === 'Reviews') {
        where.type = { in: ['rating', 'reply'] };
      } else if (filter === 'Alerts') {
        where.type = { in: ['purchase', 'order_status', 'campaign_accept', 'invite_receive', 'code_use', 'system'] };
      }
    }

    if (status === 'unread') {
      where.isRead = false;
    } else if (status === 'read') {
      where.isRead = true;
    }

    return prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async getNotificationsPaginated(userId?: string, organizationId?: string, filter?: string, page = 1, limit = 10, status?: string) {
    const where: any = { isArchived: false };

    if (userId && organizationId) {
      where.OR = [
        { userId, organizationId: null },
        { organizationId }
      ];
    } else if (userId) {
      where.userId = userId;
      where.organizationId = null;
    } else if (organizationId) {
      where.organizationId = organizationId;
    } else {
      return { items: [], total: 0, page, limit, pages: 0 };
    }

    if (filter && filter !== 'All') {
      if (filter === 'Messages') {
        where.type = 'message';
      } else if (filter === 'Reviews') {
        where.type = { in: ['rating', 'reply'] };
      } else if (filter === 'Alerts') {
        where.type = { in: ['purchase', 'order_status', 'campaign_accept', 'invite_receive', 'code_use', 'system'] };
      }
    }

    if (status === 'unread') {
      where.isRead = false;
    } else if (status === 'read') {
      where.isRead = true;
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.notification.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  }

  async markAsRead(id: string) {
    return prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  async archiveNotification(id: string) {
    return prisma.notification.update({
      where: { id },
      data: { isArchived: true },
    });
  }

  async clearAll(userId?: string, organizationId?: string) {
    const where: any = { isArchived: false };
    if (userId && organizationId) {
      where.OR = [
        { userId, organizationId: null },
        { organizationId }
      ];
    } else if (userId) {
      where.userId = userId;
      where.organizationId = null;
    } else if (organizationId) {
      where.organizationId = organizationId;
    }

    return prisma.notification.updateMany({
      where,
      data: { isArchived: true },
    });
  }

  async readAll(userId?: string, organizationId?: string) {
    const where: any = { isArchived: false, isRead: false };
    if (userId && organizationId) {
      where.OR = [
        { userId, organizationId: null },
        { organizationId }
      ];
    } else if (userId) {
      where.userId = userId;
      where.organizationId = null;
    } else if (organizationId) {
      where.organizationId = organizationId;
    }

    return prisma.notification.updateMany({
      where,
      data: { isRead: true },
    });
  }

  async sendEmail(to: string, payload: NotificationPayload): Promise<void> {
    this.logger.log(`[Email] Simulating email sent to: ${to} (Subject: ${payload.emailSubject || payload.title})`);
  }

  async sendSms(to: string, payload: NotificationPayload): Promise<void> {
    this.logger.log(`[SMS] Simulating text sent to: ${to} (Content: ${payload.smsMessage || payload.body})`);
  }

  async sendWhatsApp(to: string, payload: NotificationPayload): Promise<void> {
    this.logger.log(`[WhatsApp] Simulating WhatsApp sent to: ${to} (Content: ${payload.whatsappMessage || payload.body})`);
  }
}
