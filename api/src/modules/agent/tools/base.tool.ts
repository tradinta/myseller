import { prisma } from '../../../auth';

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
}

export abstract class BaseTool {
  abstract readonly definition: ToolDefinition;
  
  // Guard role requirement: e.g. 'admin', 'operations', 'support'
  abstract readonly requiredRole?: string;

  abstract execute(orgId: string, args: any, userId?: string): Promise<any>;

  protected async logSophiaActivity(data: {
    userId?: string;
    title: string;
    type?: 'success' | 'warning' | 'info' | 'error';
    icon?: string;
  }) {
    if (!data.userId) return;
    try {
      await prisma.activityLog.create({
        data: {
          userId: data.userId,
          title: `${data.title} (via Sophia AI)`,
          device: 'Sophia AI Assistant',
          ipAddress: '127.0.0.1 (Local AI)',
          type: data.type || 'success',
          icon: data.icon || 'ph-sparkle'
        }
      });
    } catch (e: any) {
      console.warn('Failed to log Sophia activity:', e.message);
    }
  }

  protected async dispatchSophiaNotification(data: {
    orgId: string;
    userId?: string | null;
    title: string;
    body: string;
    type: string;
    actionUrl?: string;
    actionLabel?: string;
  }) {
    try {
      await prisma.notification.create({
        data: {
          organizationId: data.orgId,
          userId: data.userId || null,
          title: data.title,
          body: data.body,
          type: data.type,
          actionUrl: data.actionUrl || null,
          actionLabel: data.actionLabel || null
        }
      });
    } catch (e: any) {
      console.warn('Failed to dispatch Sophia notification:', e.message);
    }
  }
}
