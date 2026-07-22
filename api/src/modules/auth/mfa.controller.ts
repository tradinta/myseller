import { Controller, Post, Body, Req, BadRequestException } from '@nestjs/common';
import { prisma } from '../../auth';

const mfaCodes = new Map<string, string>();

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

async function getIpLocation(ip: string): Promise<string> {
  const cleanIp = ip.replace(/^::ffff:/, '');
  if (!cleanIp || cleanIp === '127.0.0.1' || cleanIp === '::1' || cleanIp === 'localhost') {
    return 'Local Network';
  }

  // Provider 1: ipinfo.io
  try {
    const res = await fetch(`https://ipinfo.io/${cleanIp}/json`);
    if (res.ok) {
      const data = await res.json();
      if (data.city && data.country) {
        return `${data.city}, ${data.country}`;
      }
    }
  } catch (err: any) {
    console.warn(`ipinfo.io lookup failed for IP ${cleanIp}:`, err.message);
  }

  // Fallback 1: ip-api.com
  try {
    const res = await fetch(`http://ip-api.com/json/${cleanIp}`);
    if (res.ok) {
      const data = await res.json();
      if (data.status === 'success' && data.city && data.country) {
        return `${data.city}, ${data.country}`;
      }
    }
  } catch (err: any) {
    console.warn(`ip-api.com lookup failed for IP ${cleanIp}:`, err.message);
  }

  return 'Unknown Location';
}

@Controller('api')
export class MfaController {
  @Post('mfa/setup')
  setupMfa(@Body() body: { email: string }) {
    if (!body.email) {
      throw new BadRequestException('Email is required');
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    mfaCodes.set(body.email, code);
    
    console.log('\n=========================================');
    console.log(`[MFA SETUP] Verification code for user: ${body.email}`);
    console.log(`CODE: ${code}`);
    console.log('=========================================\n');
    
    return { success: true, message: 'Verification code logged to server console.' };
  }

  @Post('mfa/verify')
  async verifyMfa(@Body() body: { email: string; code: string }) {
    if (!body.email || !body.code) {
      throw new BadRequestException('Email and code are required');
    }
    const expected = mfaCodes.get(body.email);
    if (expected && expected === body.code) {
      await prisma.user.update({
        where: { email: body.email },
        data: { twoFactorEnabled: true }
      });
      mfaCodes.delete(body.email);
      return { success: true };
    }
    throw new BadRequestException('Invalid verification code');
  }

  @Post('mfa/disable')
  async disableMfa(@Body() body: { email: string }) {
    if (!body.email) {
      throw new BadRequestException('Email is required');
    }
    await prisma.user.update({
      where: { email: body.email },
      data: { twoFactorEnabled: false }
    });
    return { success: true };
  }

  @Post('mfa/status')
  async getMfaStatus(@Body() body: { email: string }) {
    if (!body.email) {
      throw new BadRequestException('Email is required');
    }
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    return { enabled: !!user?.twoFactorEnabled };
  }

  @Post('mfa/security-code')
  requestSecurityCode(@Body() body: { email: string; action: string }) {
    if (!body.email || !body.action) {
      throw new BadRequestException('Email and action are required');
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes expiration
    
    mfaCodes.set(`${body.email}:${body.action}`, `${code}:${expiresAt}`);
    
    const expiryTimeString = new Date(expiresAt).toLocaleTimeString();
    console.log('\n=========================================');
    console.log(`[SECURITY VERIFICATION] action: ${body.action.toUpperCase()}`);
    console.log(`User: ${body.email}`);
    console.log(`CODE: ${code}`);
    console.log(`Expires in: 5 minutes (at ${expiryTimeString})`);
    console.log('=========================================\n');
    
    return { success: true };
  }

  @Post('mfa/verify-security-code')
  async verifySecurityCode(@Body() body: { email: string; action: string; code: string }, @Req() req: any) {
    if (!body.email || !body.action || !body.code) {
      throw new BadRequestException('Email, action, and code are required');
    }
    const key = `${body.email}:${body.action}`;
    const stored = mfaCodes.get(key);
    
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    
    const location = await getIpLocation(ip);
    const ipAddress = `${ip} (${location})`;
    const device = parseUserAgent(req.headers['user-agent'] as string);

    if (!stored) {
      if (user) {
        await prisma.activityLog.create({
          data: {
            userId: user.id,
            title: `Failed MFA verification attempt (No code active) for "${body.action}"`,
            device,
            ipAddress,
            type: 'warning',
            icon: 'ph-shield-warning'
          }
        });
      }
      throw new BadRequestException('No verification code requested or found');
    }
    
    const [code, expiresAt] = stored.split(':');
    if (Date.now() > parseInt(expiresAt, 10)) {
      mfaCodes.delete(key);
      if (user) {
        await prisma.activityLog.create({
          data: {
            userId: user.id,
            title: `Failed MFA verification attempt (Code expired) for "${body.action}"`,
            device,
            ipAddress,
            type: 'warning',
            icon: 'ph-shield-warning'
          }
        });
      }
      throw new BadRequestException('Verification code has expired (5-minute limit)');
    }
    
    if (code === body.code) {
      mfaCodes.delete(key);
      if (user) {
        await prisma.activityLog.create({
          data: {
            userId: user.id,
            title: `Verified MFA security code for "${body.action}"`,
            device,
            ipAddress,
            type: 'success',
            icon: 'ph-shield-checkered'
          }
        });
      }
      return { success: true };
    }
    
    if (user) {
      await prisma.activityLog.create({
        data: {
          userId: user.id,
          title: `Failed MFA verification attempt (Incorrect code) for "${body.action}"`,
          device,
          ipAddress,
          type: 'warning',
          icon: 'ph-shield-warning'
        }
      });
    }
    throw new BadRequestException('Invalid verification code');
  }
}
