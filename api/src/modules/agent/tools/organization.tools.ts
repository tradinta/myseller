import { BaseTool, ToolDefinition } from './base.tool';
import { prisma } from '../../../auth';
import * as fs from 'fs';
import * as path from 'path';

export class GetOrganizationDataTool extends BaseTool {
  readonly requiredRole = 'analyst';
  readonly definition: ToolDefinition = {
    name: 'get_organization_data',
    description: 'Retrieve organization metadata, roster of members, plan details, and active invites.',
    parameters: {
      type: 'object',
      properties: {}
    }
  };

  async execute(orgId: string) {
    const org = await prisma.organization.findUnique({
      where: { id: orgId },
      include: {
        members: true
      }
    });

    // Resolve user names for each member
    let membersWithNames: any[] = [];
    if (org?.members) {
      const userIds = org.members.map((m: any) => m.userId);
      const users = await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true, email: true, image: true }
      });
      const userMap = new Map(users.map((u: any) => [u.id, u]));
      membersWithNames = org.members.map((m: any) => ({
        ...m,
        user: userMap.get(m.userId) || { name: 'Unknown', email: '' }
      }));
    }

    const invitations = await prisma.invitation.findMany({
      where: { organizationId: orgId }
    });

    let shopViews = 0;
    if (org?.metadata) {
      try {
        const meta = typeof org.metadata === 'string' ? JSON.parse(org.metadata) : org.metadata;
        shopViews = Number(meta.viewsCount) || 0;
      } catch {}
    }

    const [totalProducts, lowStockProducts, totalProductViews, paidOrders] = await Promise.all([
      prisma.product.count({ where: { organizationId: orgId, isArchived: false } }),
      prisma.product.count({ where: { organizationId: orgId, isArchived: false, quantity: { lte: 10, gt: 0 } } }),
      prisma.productView.count({ where: { product: { organizationId: orgId } } }),
      prisma.orderItem.findMany({
        where: { product: { organizationId: orgId }, order: { paymentStatus: 'paid' } },
        select: { quantity: true, price: true }
      })
    ]);

    const totalRevenueKes = paidOrders.reduce((sum, item) => sum + item.quantity * Number(item.price), 0);
    const totalItemsSold = paidOrders.reduce((sum, item) => sum + item.quantity, 0);

    return {
      org: org ? { ...org, members: membersWithNames } : null,
      invitations,
      metrics: {
        shopViews,
        totalProductViews,
        totalProducts,
        lowStockProducts,
        totalItemsSold,
        totalRevenueKes
      }
    };
  }
}

export class UpdateOrganizationDataTool extends BaseTool {
  readonly requiredRole = 'admin';
  readonly definition: ToolDefinition = {
    name: 'update_organization_data',
    description: 'Update organization policies, website URL, support contact details, bio, or socials.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Storefront display name' },
        logo: { type: 'string', description: 'Storefront logo image URL' },
        metadata: {
          type: 'object',
          properties: {
            bio: { type: 'string' },
            websiteUrl: { type: 'string' },
            instagramHandle: { type: 'string' },
            county: { type: 'string' },
            shippingPolicy: { type: 'string' },
            returnPolicy: { type: 'string' },
            supportPhone: { type: 'string' }
          }
        }
      }
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const org = await prisma.organization.findUnique({ where: { id: orgId } });
    if (!org) throw new Error('Organization not found');

    let metadata: any = {};
    if (org.metadata) {
      try {
        metadata = JSON.parse(org.metadata);
      } catch {
        metadata = {};
      }
    }
    if (args.metadata) {
      metadata = { ...metadata, ...args.metadata };
    }

    const dataToUpdate: any = {};
    if (args.name) dataToUpdate.name = args.name;
    if (args.logo) dataToUpdate.logo = args.logo;
    dataToUpdate.metadata = JSON.stringify(metadata);

    const updated = await prisma.organization.update({
      where: { id: orgId },
      data: dataToUpdate
    });

    await this.logSophiaActivity({ userId, title: 'Updated storefront settings & profile', icon: 'ph-gear' });

    return updated;
  }
}

export class GetKycStatusTool extends BaseTool {
  readonly requiredRole = 'analyst';
  readonly definition: ToolDefinition = {
    name: 'get_kyc_status',
    description: 'Check organization verification (KYC/compliance) application details and history.',
    parameters: {
      type: 'object',
      properties: {}
    }
  };

  async execute(orgId: string) {
    const org = await prisma.organization.findUnique({ where: { id: orgId } });
    const kycHistory = await prisma.kycRequest.findMany({
      where: { organizationId: orgId },
      orderBy: { submittedAt: 'desc' }
    });
    return { org, kycHistory };
  }
}

function getSellerAppUrl(): string {
  let url = process.env.SELLER_APP_URL || process.env.NEXT_PUBLIC_SELLER_URL || process.env.APP_URL || 'http://localhost:3002';
  if (url.endsWith('/')) url = url.slice(0, -1);
  return url;
}

export class CreateTeamInviteTool extends BaseTool {
  readonly requiredRole = 'admin';
  readonly definition: ToolDefinition = {
    name: 'create_team_invite',
    description: 'Create a new team member invitation for the organization (Requires Owner/Admin role). Returns full invite data including the direct copyable invite URL.',
    parameters: {
      type: 'object',
      properties: {
        email: { type: 'string', description: 'Email address of the person being invited' },
        role: { type: 'string', enum: ['admin', 'operations', 'support', 'analyst'], description: 'Role to grant (defaults to "analyst")' },
        expiresInHours: { type: 'number', description: 'Expiration duration in hours (defaults to 24)' }
      },
      required: ['email']
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { email, role = 'analyst', expiresInHours = 24 } = args;
    const emailClean = email.trim().toLowerCase();

    // Check if user is already a member
    const existingUser = await prisma.user.findUnique({ where: { email: emailClean } });
    if (existingUser) {
      const existingMember = await prisma.member.findFirst({
        where: { organizationId: orgId, userId: existingUser.id }
      });
      if (existingMember) {
        throw new Error(`User "${emailClean}" is already an active member of this organization (Role: ${existingMember.role}).`);
      }
    }

    const inviteId = `inv-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const expiresAt = new Date(Date.now() + expiresInHours * 3600 * 1000);

    const invite = await prisma.invitation.create({
      data: {
        id: inviteId,
        organizationId: orgId,
        email: emailClean,
        role,
        status: 'pending',
        expiresAt,
        inviterId: userId || 'assistant',
        createdAt: new Date()
      }
    });

    const inviteLink = `${getSellerAppUrl()}/store?accept-invite=${invite.id}`;

    await this.logSophiaActivity({ userId, title: `Sent invitation to ${emailClean} as ${role.toLowerCase()}`, icon: 'ph-paper-plane-tilt' });

    await this.dispatchSophiaNotification({
      orgId,
      title: `Team Member Invited`,
      body: `Invitation sent to ${emailClean} as ${role.toUpperCase()}.`,
      type: 'invite_receive',
      actionUrl: '/store/members'
    });

    return {
      success: true,
      inviteId: invite.id,
      email: invite.email,
      role: invite.role,
      status: invite.status,
      inviteLink,
      expiresAt: invite.expiresAt,
      createdAt: invite.createdAt
    };
  }
}

export class ListTeamInvitesTool extends BaseTool {
  readonly requiredRole = 'admin';
  readonly definition: ToolDefinition = {
    name: 'list_team_invites',
    description: 'Track and inspect all team member invitations (pending, accepted, expired, or revoked) for the organization, including their direct copyable invite links.',
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['pending', 'accepted', 'expired', 'all'], description: 'Filter by invite status (default: "all")' },
        email: { type: 'string', description: 'Filter by target invitee email' }
      }
    }
  };

  async execute(orgId: string, args: any) {
    const { status = 'all', email } = args || {};

    const where: any = { organizationId: orgId };
    if (status && status !== 'all') {
      if (status === 'expired') {
        where.expiresAt = { lt: new Date() };
      } else {
        where.status = status;
      }
    }
    if (email && email.trim()) {
      where.email = { contains: email.trim().toLowerCase(), mode: 'insensitive' };
    }

    const invites = await prisma.invitation.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });

    const sellerUrl = getSellerAppUrl();
    const now = new Date();

    const formattedInvites = invites.map(i => {
      const isExpired = i.expiresAt < now && i.status === 'pending';
      const effectiveStatus = isExpired ? 'EXPIRED' : i.status.toUpperCase();

      return {
        inviteId: i.id,
        email: i.email,
        role: i.role,
        status: effectiveStatus,
        inviteLink: `${sellerUrl}/store?accept-invite=${i.id}`,
        inviterId: i.inviterId,
        expiresAt: i.expiresAt,
        createdAt: i.createdAt
      };
    });

    return {
      totalInvites: invites.length,
      pendingCount: formattedInvites.filter(i => i.status === 'PENDING').length,
      invites: formattedInvites
    };
  }
}

export class RevokeTeamInviteTool extends BaseTool {
  readonly requiredRole = 'admin';
  readonly definition: ToolDefinition = {
    name: 'revoke_team_invite',
    description: 'Revoke or delete a pending team member invitation by invite ID or email (Requires Owner/Admin role).',
    parameters: {
      type: 'object',
      properties: {
        inviteId: { type: 'string', description: 'The invitation ID to revoke' },
        email: { type: 'string', description: 'The invited email address to revoke' }
      }
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { inviteId, email } = args || {};

    if (!inviteId && !email) {
      throw new Error('Provide either inviteId or email to revoke an invitation.');
    }

    const where: any = { organizationId: orgId };
    if (inviteId) {
      where.id = inviteId.trim();
    } else if (email) {
      where.email = email.trim().toLowerCase();
    }

    const invite = await prisma.invitation.findFirst({ where });
    if (!invite) {
      throw new Error(`Invitation not found in your organization.`);
    }

    await prisma.invitation.delete({ where: { id: invite.id } });

    await this.logSophiaActivity({ userId, title: `Revoked team invitation for ${invite.email}`, type: 'warning', icon: 'ph-trash' });

    return {
      success: true,
      revokedInviteId: invite.id,
      revokedEmail: invite.email,
      message: `Successfully revoked team invitation for ${invite.email}.`
    };
  }
}

export class ManageMembershipInviteTool extends BaseTool {
  readonly requiredRole = 'admin';
  readonly definition: ToolDefinition = {
    name: 'manage_membership_invite',
    description: 'Resend, revoke, or issue new pending team member invitations.',
    parameters: {
      type: 'object',
      properties: {
        inviteAction: { type: 'string', enum: ['create', 'resend', 'revoke'] },
        inviteId: { type: 'string', description: 'Required for resend / revoke' },
        email: { type: 'string', description: 'Required for create invite' },
        role: { type: 'string', enum: ['admin', 'operations', 'support', 'analyst'], description: 'Required for create' }
      },
      required: ['inviteAction']
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { inviteAction, inviteId, email, role } = args;

    if (inviteAction === 'revoke') {
      const invite = await prisma.invitation.findFirst({
        where: {
          organizationId: orgId,
          OR: [{ id: inviteId }, { email: email?.trim().toLowerCase() }]
        }
      });
      if (invite) {
        await prisma.invitation.delete({ where: { id: invite.id } });
      }
      return { success: true, message: 'Invitation deleted / revoked' };
    }

    if (inviteAction === 'resend') {
      const invite = await prisma.invitation.findUnique({ where: { id: inviteId } });
      if (!invite) throw new Error('Invite not found');
      const updated = await prisma.invitation.update({
        where: { id: inviteId },
        data: { expiresAt: new Date(Date.now() + 24 * 3600 * 1000) }
      });
      return {
        ...updated,
        inviteLink: `${getSellerAppUrl()}/store?accept-invite=${updated.id}`
      };
    }

    if (inviteAction === 'create') {
      if (!email) throw new Error('email is required for sending new invites');
      
      const newInv = await prisma.invitation.create({
        data: {
          id: `inv-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          organizationId: orgId,
          email: email.trim().toLowerCase(),
          role: role || 'analyst',
          status: 'pending',
          expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
          inviterId: userId || 'assistant',
          createdAt: new Date()
        }
      });

      return {
        ...newInv,
        inviteLink: `${getSellerAppUrl()}/store?accept-invite=${newInv.id}`
      };
    }

    throw new Error(`Unknown inviteAction: ${inviteAction}`);
  }
}

export class ViewAuditLogsTool extends BaseTool {
  readonly requiredRole = 'analyst';
  readonly definition: ToolDefinition = {
    name: 'view_audit_logs',
    description: 'Inspect and search organization activity/audit logs. Supports filtering by specific team member (name, email, or user ID), action type, or keyword search.',
    parameters: {
      type: 'object',
      properties: {
        member: { type: 'string', description: 'Filter by member name, email, or user ID' },
        actionType: { type: 'string', description: 'Filter by log type (e.g. "warning", "info", "success")' },
        query: { type: 'string', description: 'Keyword search in activity description' },
        limit: { type: 'number', description: 'Max log entries to retrieve (default: 40)' }
      }
    }
  };

  async execute(orgId: string, args: any) {
    const { member, actionType, query, limit = 40 } = args || {};

    // Find all org members
    const members = await prisma.member.findMany({
      where: { organizationId: orgId }
    });

    const userIds = members.map(m => m.userId);
    if (userIds.length === 0) {
      return { total: 0, logs: [] };
    }

    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, email: true }
    });
    const userMap = new Map(users.map(u => [u.id, u]));
    const memberRoleMap = new Map(members.map(m => [m.userId, m.role]));

    let targetUserIds = userIds;

    // Filter by member if specified
    if (member && member.trim()) {
      const searchVal = member.trim().toLowerCase();
      targetUserIds = users
        .filter(u => 
          u.id.toLowerCase() === searchVal ||
          (u.name && u.name.toLowerCase().includes(searchVal)) ||
          (u.email && u.email.toLowerCase().includes(searchVal))
        )
        .map(u => u.id);

      if (targetUserIds.length === 0) {
        return {
          total: 0,
          filterApplied: { member },
          logs: [],
          message: `No team member found matching "${member}".`
        };
      }
    }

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

    const where: any = {
      userId: { in: targetUserIds },
      NOT: {
        OR: personalAccountKeywords.map(kw => ({
          title: { contains: kw, mode: 'insensitive' }
        }))
      }
    };

    if (actionType && actionType.trim()) {
      where.type = actionType.trim().toLowerCase();
    }

    if (query && query.trim()) {
      where.title = { contains: query.trim(), mode: 'insensitive' };
    }

    const logs = await prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.min(Number(limit) || 40, 100)
    });

    return {
      total: logs.length,
      filterApplied: { member: member || null, actionType: actionType || null, query: query || null },
      logs: logs.map(l => {
        const u: any = userMap.get(l.userId);

        return {
          id: l.id,
          memberName: u?.name || 'Unknown',
          memberEmail: u?.email || 'N/A',
          memberRole: memberRoleMap.get(l.userId) || 'N/A',
          userId: l.userId,
          title: l.title,
          type: l.type,
          icon: l.icon,
          device: l.device,
          ipAddress: l.ipAddress,
          createdAt: l.createdAt
        };
      })
    };
  }
}

export class GetFinancialsTool extends BaseTool {
  readonly requiredRole = 'admin';
  readonly definition: ToolDefinition = {
    name: 'get_financials',
    description: 'Access the total gross revenue, transaction payouts list, and statement records.',
    parameters: {
      type: 'object',
      properties: {}
    }
  };

  async execute(orgId: string) {
    const orders = await prisma.order.findMany({
      where: {
        items: {
          some: {
            product: { organizationId: orgId }
          }
        }
      },
      include: { items: true }
    });

    const grossSales = orders.reduce((sum: number, o: any) => sum + Number(o.totalAmount), 0);
    const totalOrders = orders.length;

    let statements: any[] = [];
    try {
      const dbPath = path.join(process.cwd(), 'data', 'statements.json');
      if (fs.existsSync(dbPath)) {
        const fileData = fs.readFileSync(dbPath, 'utf-8');
        const parsed = JSON.parse(fileData);
        if (Array.isArray(parsed)) {
          statements = parsed.filter((s: any) => s.orgId === orgId);
        }
      }
    } catch (e) {
      console.warn('Failed to read statements JSON inside agent tool:', e);
    }

    return {
      grossSales,
      totalOrders,
      orders: orders.slice(0, 15),
      statements
    };
  }
}

export class QuickMathCalculatorTool extends BaseTool {
  readonly requiredRole = 'analyst';
  readonly definition: ToolDefinition = {
    name: 'quick_math_calculator',
    description: 'Evaluate mathematical arithmetic equations precisely (e.g. formulas or percentages).',
    parameters: {
      type: 'object',
      properties: {
        expression: { type: 'string', description: 'Math expression e.g. "45000 * 0.15"' }
      },
      required: ['expression']
    }
  };

  async execute(orgId: string, args: any) {
    const { expression } = args;
    try {
      // Safe arithmetic-only evaluation (regex filter to avoid code injection)
      const cleanExpr = expression.replace(/[^0-9+\-*/().\s]/g, '');
      const result = new Function(`return (${cleanExpr})`)();
      return { expression, result };
    } catch {
      throw new Error(`Failed to evaluate expression: ${expression}`);
    }
  }
}

export class ListNotificationsTool extends BaseTool {
  readonly requiredRole = 'analyst';
  readonly definition: ToolDefinition = {
    name: 'list_notifications',
    description: 'Retrieve recent store & organization notifications (alerts, purchases, rating reviews, messages, team invites). Can filter by status ("unread", "read", "all") or category ("Messages", "Reviews", "Alerts").',
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['unread', 'read', 'all'], description: 'Filter by read status (default: "all")' },
        filter: { type: 'string', enum: ['All', 'Messages', 'Reviews', 'Alerts'], description: 'Filter by notification category' },
        limit: { type: 'number', description: 'Max notifications to fetch (default: 15)' }
      }
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { status = 'all', filter = 'All', limit = 15 } = args || {};

    const where: any = {
      isArchived: false,
      OR: [
        { organizationId: orgId },
        ...(userId ? [{ userId, organizationId: null }] : [])
      ]
    };

    if (status === 'unread') {
      where.isRead = false;
    } else if (status === 'read') {
      where.isRead = true;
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

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.min(Number(limit) || 15, 50)
    });

    const unreadCount = notifications.filter(n => !n.isRead).length;

    return {
      total: notifications.length,
      unreadCount,
      filterApplied: { status, filter },
      notifications: notifications.map(n => ({
        id: n.id,
        title: n.title,
        body: n.body,
        type: n.type,
        isRead: n.isRead,
        actionUrl: n.actionUrl,
        actionLabel: n.actionLabel,
        createdAt: n.createdAt
      }))
    };
  }
}

export class MarkNotificationReadTool extends BaseTool {
  readonly requiredRole = 'analyst';
  readonly definition: ToolDefinition = {
    name: 'mark_notification_read',
    description: 'Mark one specific notification or all organization notifications as read.',
    parameters: {
      type: 'object',
      properties: {
        notificationId: { type: 'string', description: 'ID of the specific notification to mark as read' },
        markAll: { type: 'boolean', description: 'If true, marks all organization notifications as read' }
      }
    }
  };

  async execute(orgId: string, args: any, userId?: string) {
    const { notificationId, markAll } = args || {};

    if (markAll) {
      const where: any = {
        isArchived: false,
        isRead: false,
        OR: [
          { organizationId: orgId },
          ...(userId ? [{ userId, organizationId: null }] : [])
        ]
      };

      const res = await prisma.notification.updateMany({
        where,
        data: { isRead: true }
      });

      await this.logSophiaActivity({
        userId,
        title: `Marked all store notifications as read (${res.count} updated)`,
        icon: 'ph-checks'
      });

      return {
        success: true,
        count: res.count,
        message: `Successfully marked ${res.count} notifications as read.`
      };
    }

    if (notificationId) {
      const updated = await prisma.notification.update({
        where: { id: notificationId.trim() },
        data: { isRead: true }
      });

      await this.logSophiaActivity({
        userId,
        title: `Marked notification "${updated.title}" as read`,
        icon: 'ph-check-circle'
      });

      return {
        success: true,
        notificationId: updated.id,
        title: updated.title,
        isRead: updated.isRead,
        message: `Notification "${updated.title}" marked as read.`
      };
    }

    throw new Error('Provide notificationId or set markAll to true.');
  }
}
