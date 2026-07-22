import { Controller, Get, Post, Body, Query, Req, Res, BadRequestException } from '@nestjs/common';
import { prisma } from '../../auth';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import { randomBytes, randomUUID } from 'crypto';

const resetPasswordCodes = new Map<string, { code: string; expiresAt: number }>();
const changeEmailCodes = new Map<string, { code: string; expiresAt: number }>();

function parseUserAgent(ua: string | null): string {
  if (!ua) return 'Unknown Device';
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

  return `${browser} on ${os}`;
}

@Controller()
export class AuthController {
  @Post('api/reset-password/send')
  async sendResetPasswordCode(@Body() body: { email: string }) {
    if (!body.email) {
      throw new BadRequestException('Email is required');
    }
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    resetPasswordCodes.set(body.email, {
      code,
      expiresAt: Date.now() + 10 * 60 * 1000
    });

    console.log('\n=========================================');
    console.log(`[PASSWORD RESET] Code for user: ${body.email}`);
    console.log(`CODE: ${code}`);
    console.log('=========================================\n');

    return { success: true };
  }

  @Post('api/reset-password/verify')
  async verifyAndResetPassword(@Body() body: { email: string; code: string; newPassword: string }) {
    if (!body.email || !body.code || !body.newPassword) {
      throw new BadRequestException('Email, code, and new password are required');
    }

    const stored = resetPasswordCodes.get(body.email);
    if (!stored || stored.code !== body.code || stored.expiresAt < Date.now()) {
      throw new BadRequestException('Invalid or expired password reset code');
    }

    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    const account = await prisma.account.findFirst({
      where: { userId: user.id, providerId: 'email' }
    });
    if (account && account.password) {
      const isSame = await verifyPassword({
        password: body.newPassword,
        hash: account.password
      });
      if (isSame) {
        throw new BadRequestException('You have used this password before, so we recommend you use a different secure password.');
      }
    }

    const hashedPassword = await hashPassword(body.newPassword);
    await prisma.account.updateMany({
      where: { userId: user.id, providerId: 'email' },
      data: { password: hashedPassword }
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordChangedAt: new Date() }
    });

    resetPasswordCodes.delete(body.email);
    return { success: true };
  }

  @Post('api/change-email/send')
  async sendChangeEmailCode(@Body() body: { email: string }) {
    if (!body.email) {
      throw new BadRequestException('Email is required');
    }
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    changeEmailCodes.set(body.email, {
      code,
      expiresAt: Date.now() + 10 * 60 * 1000
    });

    console.log('\n=========================================');
    console.log(`[EMAIL CHANGE] Code for user: ${body.email}`);
    console.log(`CODE: ${code}`);
    console.log('=========================================\n');

    return { success: true };
  }

  @Post('api/change-email/verify')
  async verifyAndChangeEmail(@Body() body: { email: string; code: string; newEmail: string }) {
    if (!body.email || !body.code || !body.newEmail) {
      throw new BadRequestException('Current email, code, and new email are required');
    }

    const stored = changeEmailCodes.get(body.email);
    if (!stored || stored.code !== body.code || stored.expiresAt < Date.now()) {
      throw new BadRequestException('Invalid or expired email change code');
    }

    const currentEmailUser = await prisma.user.findUnique({ where: { email: body.email } });
    if (!currentEmailUser) {
      throw new BadRequestException('Current user not found');
    }

    const newEmailUser = await prisma.user.findUnique({ where: { email: body.newEmail } });
    if (newEmailUser) {
      throw new BadRequestException('New email address is already registered');
    }

    await prisma.user.update({
      where: { id: currentEmailUser.id },
      data: { email: body.newEmail }
    });

    changeEmailCodes.delete(body.email);
    return { success: true };
  }

  @Post('api/security/profile-details')
  async getProfileDetails(@Body() body: { email: string }) {
    if (!body.email) {
      throw new BadRequestException('Email is required');
    }
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user) {
      throw new BadRequestException('User not found');
    }
    return {
      email: user.email,
      passwordChangedAt: user.passwordChangedAt ? user.passwordChangedAt.toISOString() : null,
      createdAt: user.createdAt.toISOString()
    };
  }

  @Post('api/magic-link/send')
  async sendMagicLink(@Body() body: { email: string }) {
    if (!body.email) {
      throw new BadRequestException('Email is required');
    }
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    const token = randomUUID();
    
    await prisma.verification.create({
      data: {
        identifier: body.email,
        value: token,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000)
      }
    });

    console.log('\n=========================================');
    console.log(`[MAGIC LINK SIGN IN] Generated link for: ${body.email}`);
    console.log(`LINK: http://localhost:3001/api/magic-link/verify?token=${token}`);
    console.log('=========================================\n');

    return { success: true };
  }

  @Get('api/magic-link/verify')
  async verifyMagicLink(@Query('token') token: string, @Req() req: any, @Res() res: any) {
    if (!token) {
      return res.redirect(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/login?error=Token%20is%20required`);
    }

    const verification = await prisma.verification.findFirst({
      where: {
        value: token,
        expiresAt: { gte: new Date() }
      }
    });

    if (!verification) {
      return res.redirect(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/login?error=Invalid%20or%20expired%20magic%20link`);
    }

    const user = await prisma.user.findUnique({ where: { email: verification.identifier } });
    if (!user) {
      await prisma.verification.delete({ where: { id: verification.id } }).catch(() => {});
      return res.redirect(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/login?error=User%20not%20found`);
    }

    const sessionToken = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await prisma.session.create({
      data: {
        id: 'magic-' + Date.now() + '-' + Math.random().toString(36).substring(2),
        token: sessionToken,
        userId: user.id,
        expiresAt,
        userAgent: req.headers['user-agent'] || 'Magic Link Agent',
        ipAddress: req.ip || '127.0.0.1'
      }
    });

    await prisma.activityLog.create({
      data: {
        id: 'act-' + Date.now() + '-' + Math.random().toString(36).substring(2),
        userId: user.id,
        title: 'Logged in via Magic Link',
        device: parseUserAgent(req.headers['user-agent'] as string),
        ipAddress: req.ip || '127.0.0.1',
        type: 'success',
        icon: 'ph-link'
      }
    });

    await prisma.verification.delete({ where: { id: verification.id } }).catch(() => {});

    res.cookie('better-auth.session_token', sessionToken, {
      httpOnly: true,
      secure: false, // development localhost
      sameSite: 'lax',
      path: '/',
      expires: expiresAt
    });

    return res.redirect(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/profile`);
  }
}
