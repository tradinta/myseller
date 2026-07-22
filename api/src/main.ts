import 'reflect-metadata';
// Sync reload: Prisma Client updated
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { toNodeHandler } from 'better-auth/node';
import { auth, prisma } from './auth';
import cors from 'cors';
import express from 'express';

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

async function getIpDetails(ip: string): Promise<string> {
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

  // Fallback 2: ipapi.co
  try {
    const res = await fetch(`https://ipapi.co/${cleanIp}/json/`);
    if (res.ok) {
      const data = await res.json();
      if (data.city && data.country_name) {
        return `${data.city}, ${data.country_name}`;
      }
    }
  } catch (err: any) {
    console.warn(`ipapi.co lookup failed for IP ${cleanIp}:`, err.message);
  }

  return 'Unknown Location';
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  app.enableCors({
    origin: ['http://localhost:3000', 'http://localhost:3002', 'http://localhost:3003', 'http://localhost:3004'],
    credentials: true,
  });

  // Mount better-auth to the underlying express instance
  const httpAdapter = app.getHttpAdapter();
  const expressApp = httpAdapter.getInstance();
  
  expressApp.use('/api/auth', cors({
    origin: ['http://localhost:3000', 'http://localhost:3002', 'http://localhost:3003', 'http://localhost:3004'],
    credentials: true,
  }));

  // Parse JSON payloads globally
  expressApp.use(express.json());

  const pendingLogins = new Map<string, any>();

  // Intercept sign-in/email to enforce 2FA and log activity
  expressApp.post('/api/auth/sign-in/email', async (req: express.Request, res: express.Response) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    try {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return res.status(400).json({ message: 'Invalid email or password' });
      }

      // Prepare request headers to forward
      const headers = new Headers();
      if (req.headers['user-agent']) headers.set('user-agent', req.headers['user-agent'] as string);
      if (req.headers['x-forwarded-for']) headers.set('x-forwarded-for', req.headers['x-forwarded-for'] as string);
      else headers.set('x-forwarded-for', req.socket.remoteAddress || '127.0.0.1');

      // 1. Programmatically test credentials against Better Auth
      const authResponse = await auth.api.signInEmail({
        body: { email, password },
        headers,
        asResponse: true
      });

      if (!authResponse.ok) {
        // Log failed login attempt
        const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
        const location = await getIpDetails(ip);
        await prisma.activityLog.create({
          data: {
            userId: user.id,
            title: 'Failed login attempt',
            device: parseUserAgent(req.headers['user-agent'] as string),
            ipAddress: `${ip} (${location})`,
            type: 'warning',
            icon: 'ph-warning'
          }
        });

        res.status(authResponse.status);
        authResponse.headers.forEach((val, key) => res.setHeader(key, val));
        return res.json(await authResponse.json());
      }

      // 2. Check if user has 2FA enabled
      if (user.twoFactorEnabled) {
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = Date.now() + 5 * 60 * 1000;
        pendingLogins.set(email, { password, code, expiresAt });

        const expiryTimeString = new Date(expiresAt).toLocaleTimeString();
        console.log('\n=========================================');
        console.log('[MFA LOGIN VERIFICATION REQUIRED]');
        console.log(`User: ${email}`);
        console.log(`CODE: ${code}`);
        console.log(`Expires in: 5 minutes (at ${expiryTimeString})`);
        console.log('=========================================\n');

        return res.json({ twoFactorRequired: true, email });
      }

      // 3. 2FA is not enabled: complete sign in normally by writing cookies/headers
      authResponse.headers.forEach((val, key) => res.setHeader(key, val));
      const data = await authResponse.json();

      // Log successful login
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const location = await getIpDetails(ip);
      await prisma.activityLog.create({
        data: {
          userId: user.id,
          title: 'Logged in successfully',
          device: parseUserAgent(req.headers['user-agent'] as string),
          ipAddress: `${ip} (${location})`,
          type: 'success',
          icon: 'ph-sign-in'
        }
      });

      return res.json(data);
    } catch (err: any) {
      console.error('Sign-in intercept error:', err);
      return res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Verify MFA code during login
  expressApp.post('/api/auth/mfa/verify-login', async (req: express.Request, res: express.Response) => {
    const { email, password, code } = req.body;
    if (!email || !password || !code) {
      return res.status(400).json({ message: 'Email, password, and code are required' });
    }

    const pending = pendingLogins.get(email);
    if (!pending || pending.code !== code || pending.expiresAt < Date.now()) {
      // Log failed 2FA verification attempt
      const user = await prisma.user.findUnique({ where: { email } });
      if (user) {
        const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
        const location = await getIpDetails(ip);
        await prisma.activityLog.create({
          data: {
            userId: user.id,
            title: 'Failed Two-Factor login verification',
            device: parseUserAgent(req.headers['user-agent'] as string),
            ipAddress: `${ip} (${location})`,
            type: 'warning',
            icon: 'ph-shield-warning'
          }
        });
      }
      return res.status(400).json({ message: 'Invalid or expired 2FA code' });
    }

    // Code verified! Complete sign in
    try {
      const headers = new Headers();
      if (req.headers['user-agent']) headers.set('user-agent', req.headers['user-agent'] as string);
      if (req.headers['x-forwarded-for']) headers.set('x-forwarded-for', req.headers['x-forwarded-for'] as string);
      else headers.set('x-forwarded-for', req.socket.remoteAddress || '127.0.0.1');

      const authResponse = await auth.api.signInEmail({
        body: { email, password },
        headers,
        asResponse: true
      });

      authResponse.headers.forEach((val, key) => res.setHeader(key, val));
      const data = await authResponse.json();

      const user = await prisma.user.findUnique({ where: { email } });
      if (user) {
        const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
        const location = await getIpDetails(ip);
        await prisma.activityLog.create({
          data: {
            userId: user.id,
            title: 'Logged in successfully (Two-Factor verified)',
            device: parseUserAgent(req.headers['user-agent'] as string),
            ipAddress: `${ip} (${location})`,
            type: 'success',
            icon: 'ph-shield-checkered'
          }
        });
      }

      pendingLogins.delete(email);
      return res.json(data);
    } catch (err: any) {
      console.error('MFA verify login error:', err);
      return res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Intercept sign-up to log activity with IP location lookup
  expressApp.post('/api/auth/sign-up/email', async (req: express.Request, res: express.Response) => {
    const { email, name, password } = req.body;
    try {
      const headers = new Headers();
      if (req.headers['user-agent']) headers.set('user-agent', req.headers['user-agent'] as string);
      if (req.headers['x-forwarded-for']) headers.set('x-forwarded-for', req.headers['x-forwarded-for'] as string);
      else headers.set('x-forwarded-for', req.socket.remoteAddress || '127.0.0.1');

      const authResponse = await auth.api.signUpEmail({
        body: { email, name, password },
        headers,
        asResponse: true
      });

      if (!authResponse.ok) {
        res.status(authResponse.status);
        authResponse.headers.forEach((val, key) => res.setHeader(key, val));
        return res.json(await authResponse.json());
      }

      authResponse.headers.forEach((val, key) => res.setHeader(key, val));
      const data = await authResponse.json();

      const user = await prisma.user.findUnique({ where: { email } });
      if (user) {
        const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
        const location = await getIpDetails(ip);
        await prisma.activityLog.create({
          data: {
            userId: user.id,
            title: 'Account created',
            device: parseUserAgent(req.headers['user-agent'] as string),
            ipAddress: `${ip} (${location})`,
            type: 'success',
            icon: 'ph-plus-circle'
          }
        });
      }

      return res.json(data);
    } catch (err: any) {
      console.error('Sign-up intercept error:', err);
      return res.status(500).json({ message: 'Internal server error' });
    }
  });

  expressApp.get('/api/organizations/check-slug/:slug', async (req: express.Request, res: express.Response) => {
    const { slug } = req.params;
    if (!slug) {
      return res.status(400).json({ message: 'Slug is required' });
    }
    try {
      const org = await prisma.organization.findUnique({
        where: { slug: slug.toLowerCase() }
      });
      return res.json({ available: !org });
    } catch (err) {
      console.error('Slug check error:', err);
      return res.status(500).json({ message: 'Internal server error' });
    }
  });

  expressApp.get('/api/organizations/details/:orgId', async (req: express.Request, res: express.Response) => {
    const { orgId } = req.params;
    if (!orgId) {
      return res.status(400).json({ message: 'Organization ID is required' });
    }
    try {
      let org = await prisma.organization.findUnique({
        where: { id: orgId },
        include: {
          members: true
        }
      });

      if (!org) {
        org = await prisma.organization.findUnique({
          where: { slug: orgId.toLowerCase() },
          include: {
            members: true
          }
        });
      }

      if (!org) {
        return res.status(404).json({ message: 'Organization not found' });
      }

      // Find the owner of the organization
      const ownerMember = org.members.find(m => m.role === 'owner');
      let ownerUser = null;
      if (ownerMember) {
        ownerUser = await prisma.user.findUnique({
          where: { id: ownerMember.userId },
          select: { name: true, email: true }
        });
      }

      let verified = false;
      let metaObj: any = {};
      if (org.metadata) {
        try {
          metaObj = typeof org.metadata === 'string' ? JSON.parse(org.metadata) : org.metadata;
          verified = metaObj.verified === true || metaObj.verified === 'true';
        } catch {}
      }

      // Compute aggregate store views (product views + profile visits)
      const productViewsCount = await prisma.productView.count({
        where: { product: { organizationId: org.id } }
      });
      const profileViews = Number(metaObj.viewsCount) || 0;
      const totalViews = Math.max(1, productViewsCount + profileViews);
      metaObj.viewsCount = totalViews;

      return res.json({
        id: org.id,
        name: org.name,
        slug: org.slug,
        logo: org.logo,
        createdAt: org.createdAt,
        metadata: JSON.stringify(metaObj),
        viewsCount: totalViews,
        verified,
        owner: ownerUser ? {
          name: ownerUser.name,
          email: ownerUser.email
        } : null
      });
    } catch (err) {
      console.error('Fetch organization details error:', err);
      return res.status(500).json({ message: 'Internal server error' });
    }
  });

  expressApp.post('/api/organizations/details/:orgId/view', async (req: express.Request, res: express.Response) => {
    const { orgId } = req.params;
    try {
      let org = await prisma.organization.findFirst({
        where: { OR: [{ id: orgId }, { slug: orgId.toLowerCase() }] }
      });
      if (org) {
        let meta: any = {};
        try {
          if (typeof org.metadata === 'string') meta = JSON.parse(org.metadata);
          else if (org.metadata) meta = org.metadata;
        } catch {}
        meta.viewsCount = (Number(meta.viewsCount) || 0) + 1;
        await prisma.organization.update({
          where: { id: org.id },
          data: { metadata: JSON.stringify(meta) }
        });
      }
      return res.json({ success: true });
    } catch {
      return res.json({ success: false });
    }
  });

  expressApp.get('/api/organizations/invitations/details/:id', async (req: express.Request, res: express.Response) => {
    const { id } = req.params;
    try {
      const inv = await prisma.invitation.findUnique({
        where: { id },
        include: {
          organization: true
        }
      });

      if (!inv) {
        return res.status(404).json({ valid: false, error: 'Invitation not found or invalid' });
      }

      // Check member count
      const memberCount = await prisma.member.count({
        where: { organizationId: inv.organizationId }
      });

      // Redact target email (e.g. john.doe@example.com -> j***e@example.com)
      const parts = inv.email.split('@');
      let redactedEmail = inv.email;
      if (parts.length === 2) {
        const name = parts[0];
        const domain = parts[1];
        if (name.length > 2) {
          redactedEmail = `${name[0]}***${name[name.length - 1]}@${domain}`;
        } else {
          redactedEmail = `${name[0]}***@${domain}`;
        }
      }

      // Fetch inviter info
      let inviterName = 'Store Administrator';
      if (inv.inviterId) {
        const inviterUser = await prisma.user.findUnique({
          where: { id: inv.inviterId },
          select: { name: true }
        });
        if (inviterUser?.name) inviterName = inviterUser.name;
      }

      const isExpired = inv.expiresAt < new Date() || inv.status !== 'pending';

      return res.json({
        valid: !isExpired,
        invitation: {
          id: inv.id,
          email: inv.email,
          redactedEmail,
          role: inv.role,
          status: inv.status,
          expiresAt: inv.expiresAt,
          inviterName,
          isExpired
        },
        organization: {
          id: inv.organization.id,
          name: inv.organization.name,
          slug: inv.organization.slug,
          logo: inv.organization.logo,
          memberCount
        }
      });
    } catch (err: any) {
      console.error('Fetch invitation details error:', err);
      return res.status(500).json({ valid: false, error: 'Failed to retrieve invitation details' });
    }
  });

  expressApp.use('/api/auth', toNodeHandler(auth));

  const port = process.env.PORT || 3001;
  await app.listen(port, '0.0.0.0');
  console.log(`NestJS API running on http://0.0.0.0:${port}`);
}
bootstrap();
