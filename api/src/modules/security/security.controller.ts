import { Controller, Post, Body, Req, BadRequestException, UseGuards } from '@nestjs/common';
import { prisma } from '../../auth';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import { AuthGuard } from '../../guards/auth.guard';

@Controller('api/security')
@UseGuards(AuthGuard)
export class SecurityController {

  @Post('sessions')
  async getSessions(@Body() body: { email: string }) {
    if (!body.email) {
      throw new BadRequestException('Email is required');
    }
    try {
      const user = await prisma.user.findUnique({
        where: { email: body.email }
      });
      if (!user) {
        throw new BadRequestException('User not found');
      }

      const sessions = await prisma.session.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' }
      });

      return sessions;
    } catch (err: any) {
      console.error('Failed to fetch sessions:', err);
      throw new BadRequestException(`Failed to retrieve sessions: ${err.message}`);
    }
  }

  @Post('terminate-session')
  async terminateSession(@Body() body: { sessionId: string }) {
    if (!body.sessionId) {
      throw new BadRequestException('Session ID is required');
    }
    try {
      await prisma.session.delete({
        where: { id: body.sessionId }
      });
      return { success: true };
    } catch (err: any) {
      console.error('Failed to terminate session:', err);
      throw new BadRequestException(`Failed to terminate session: ${err.message}`);
    }
  }

  @Post('change-password')
  async changePassword(@Body() body: any) {
    const { email, currentPassword, newPassword } = body;
    if (!email || !currentPassword || !newPassword) {
      throw new BadRequestException('Email, current password, and new password are required');
    }

    try {
      const account = await prisma.account.findFirst({
        where: {
          user: { email },
          providerId: 'credential'
        }
      });

      if (!account || !account.password) {
        throw new BadRequestException('User account or password not found');
      }

      const isValid = await verifyPassword({
        password: currentPassword,
        hash: account.password
      });

      if (!isValid) {
        throw new BadRequestException('Incorrect current password');
      }

      const hashed = await hashPassword(newPassword);

      await prisma.account.update({
        where: { id: account.id },
        data: { password: hashed }
      });

      // Update passwordChangedAt timestamp
      await prisma.user.update({
        where: { email },
        data: { passwordChangedAt: new Date() }
      });

      return { success: true };
    } catch (err: any) {
      console.error('Failed to change password:', err);
      throw new BadRequestException(err.message || 'Failed to update password');
    }
  }

  @Post('activity-logs')
  async getActivityLogs(@Body() body: { email: string }) {
    if (!body.email) {
      throw new BadRequestException('Email is required');
    }
    try {
      const user = await prisma.user.findUnique({
        where: { email: body.email }
      });
      if (!user) {
        throw new BadRequestException('User not found');
      }

      const logs = await prisma.activityLog.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 50
      });

      return logs;
    } catch (err: any) {
      console.error('Failed to fetch activity logs:', err);
      throw new BadRequestException(`Failed to retrieve logs: ${err.message}`);
    }
  }

  @Post('log-activity')
  async logActivity(@Body() body: { email: string; title: string; type?: string; icon?: string }, @Req() req: any) {
    if (!body.email || !body.title) {
      throw new BadRequestException('Email and title are required');
    }
    try {
      const user = await prisma.user.findUnique({
        where: { email: body.email }
      });
      if (!user) {
        throw new BadRequestException('User not found');
      }

      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const cleanIp = ip.replace(/^::ffff:/, '');
      let location = 'Local Network';
      
      if (cleanIp && cleanIp !== '127.0.0.1' && cleanIp !== '::1' && cleanIp !== 'localhost') {
        try {
          const res = await fetch(`https://ipinfo.io/${cleanIp}/json`);
          if (res.ok) {
            const data = await res.json();
            if (data.city && data.country) {
              location = `${data.city}, ${data.country}`;
            }
          }
        } catch {}
      }

      const ipAddress = `${ip} (${location})`;

      const ua = req.headers['user-agent'] || '';
      const uaLower = ua.toLowerCase();
      let browser = 'Device';
      let os = 'OS';

      if (uaLower.includes('chrome')) browser = 'Chrome';
      else if (uaLower.includes('firefox')) browser = 'Firefox';
      else if (uaLower.includes('safari') && !uaLower.includes('chrome')) browser = 'Safari';
      else if (uaLower.includes('edge')) browser = 'Edge';

      if (uaLower.includes('windows')) os = 'Windows';
      else if (uaLower.includes('macintosh') || uaLower.includes('mac os')) os = 'macOS';
      else if (uaLower.includes('iphone') || uaLower.includes('ipad')) os = 'iOS';
      else if (uaLower.includes('android')) os = 'Android';
      else if (uaLower.includes('linux')) os = 'Linux';

      const device = `${browser} on ${os}`;

      const log = await prisma.activityLog.create({
        data: {
          userId: user.id,
          title: body.title,
          type: body.type || 'success',
          icon: body.icon || 'ph-gear',
          device,
          ipAddress
        }
      });
      return log;
    } catch (err: any) {
      console.error('Failed to log activity:', err);
      throw new BadRequestException(`Failed to log activity: ${err.message}`);
    }
  }
}
