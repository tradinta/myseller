import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { auth, prisma } from '../auth';

@Injectable()
export class AuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    try {
      // 1. Try better-auth session API first
      const sessionData = await auth.api.getSession({
        headers: request.headers,
      });

      if (sessionData && sessionData.user) {
        request.user = sessionData.user;
        request.session = sessionData.session;
        return true;
      }

      // 2. Try cookie or Bearer token fallback via Prisma query
      const authHeader = request.headers['authorization'] || '';
      const cookieHeader = request.headers['cookie'] || '';
      let token = '';

      if (authHeader.startsWith('Bearer ')) {
        token = authHeader.replace('Bearer ', '').trim();
      } else if (cookieHeader.includes('better-auth.session_token=')) {
        token = cookieHeader.split('better-auth.session_token=')[1]?.split(';')[0]?.trim();
      }

      if (token) {
        const dbSession = await prisma.session.findUnique({
          where: { token },
          include: { user: true },
        });

        if (dbSession && dbSession.user && new Date(dbSession.expiresAt) > new Date()) {
          request.user = dbSession.user;
          request.session = dbSession;
          return true;
        }
      }
    } catch (err) {
      console.warn('AuthGuard session verification error:', err);
    }

    throw new UnauthorizedException('Authentication required. Please sign in.');
  }
}
