import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // If no specific role is required, allow access for any authenticated user
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Access denied. Session authentication required.');
    }

    const userRole = (user.role || '').toLowerCase();

    // Check if user has an authorized staff/moderator/admin role
    const hasRole = requiredRoles.some((role) => {
      const targetRole = role.toLowerCase();
      if (targetRole === 'admin' && userRole === 'admin') return true;
      if (targetRole === 'moderator' && (userRole === 'moderator' || userRole === 'admin')) return true;
      if (targetRole === 'staff' && (userRole === 'staff' || userRole === 'moderator' || userRole === 'admin')) return true;
      return userRole === targetRole;
    });

    if (hasRole) {
      return true;
    }

    throw new ForbiddenException(
      `Access denied. Role [${requiredRoles.join(', ')}] required. Your current role: [${userRole || 'standard user'}]`
    );
  }
}
