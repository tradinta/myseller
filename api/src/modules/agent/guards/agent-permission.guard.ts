import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { prisma } from '../../../auth';

@Injectable()
export class AgentPermissionGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const { orgId, userId, toolName } = request.body;

    if (!orgId || !userId) {
      request.userRole = 'analyst';
      return true;
    }

    // Resolve user membership
    const membership = await prisma.member.findFirst({
      where: { userId, organizationId: orgId }
    });

    if (!membership) {
      request.userRole = 'analyst';
      return true;
    }

    request.userRole = membership.role;
    return true;
  }

  static hasRoleAccess(userRole: string, requiredRole: string): boolean {
    const rolesHierarchy = ['analyst', 'support', 'operations', 'admin', 'owner'];
    const normUser = (userRole || 'analyst').toLowerCase();
    const normReq = (requiredRole || 'operations').toLowerCase();

    // Map custom domain role aliases to hierarchy
    const reqRole = normReq === 'marketing' || normReq === 'inventory' ? 'operations' : normReq;

    const userIndex = rolesHierarchy.indexOf(normUser);
    const requiredIndex = rolesHierarchy.indexOf(reqRole);

    if (userIndex === -1) return false;
    if (requiredIndex === -1) return true; // Default allow for authenticated org members if role is custom
    return userIndex >= requiredIndex;
  }
}
