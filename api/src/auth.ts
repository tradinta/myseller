import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaClient } from "@prisma/client";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import ws from "ws";
import * as dotenv from "dotenv";
import { passkey } from "@better-auth/passkey";
import { organization } from "better-auth/plugins";


import { createAccessControl } from "better-auth/plugins/access";

import { resolve } from 'path';

dotenv.config({ path: resolve(__dirname, '../.env'), override: true });
dotenv.config({ path: resolve(__dirname, '../../.env'), override: true });

neonConfig.webSocketConstructor = ws;

const connectionString = process.env.DATABASE_URL!;
const adapter = new PrismaNeon({ connectionString });

const basePrisma = new PrismaClient({ adapter });

export const prisma = (basePrisma as any).$extends({
  query: {
    invitation: {
      async create({ args, query }: any) {
        const orgId = args.data?.organizationId;
        if (orgId) {
          const memberCount = await basePrisma.member.count({ where: { organizationId: orgId } });
          const pendingInviteCount = await basePrisma.invitation.count({ where: { organizationId: orgId, status: 'pending' } });
          const total = memberCount + pendingInviteCount;

          const org = await basePrisma.organization.findUnique({ where: { id: orgId } });
          let plan = 'starter';
          if (org?.metadata) {
            try {
              const meta = JSON.parse(org.metadata);
              plan = (meta.plan || 'starter').toLowerCase();
            } catch {}
          }

          let limit = 10;
          if (plan === 'growth') limit = 25;
          else if (plan === 'scale') limit = 100;

          if (total >= limit) {
            throw new Error(`Plan limit reached. Your organization is on the ${plan} plan which allows up to ${limit} members (including pending invites). Please upgrade your plan.`);
          }
        }
        return query(args);
      }
    },
    member: {
      async create({ args, query }: any) {
        const orgId = args.data?.organizationId;
        if (orgId) {
          const memberCount = await basePrisma.member.count({ where: { organizationId: orgId } });

          const org = await basePrisma.organization.findUnique({ where: { id: orgId } });
          let plan = 'starter';
          if (org?.metadata) {
            try {
              const meta = JSON.parse(org.metadata);
              plan = (meta.plan || 'starter').toLowerCase();
            } catch {}
          }

          let limit = 10;
          if (plan === 'growth') limit = 25;
          else if (plan === 'scale') limit = 100;

          if (memberCount >= limit) {
            throw new Error(`Plan limit reached. Your organization is on the ${plan} plan which allows up to ${limit} members. Please upgrade your plan.`);
          }
        }
        return query(args);
      }
    }
  }
}) as any;

const statement = {
  organization: ["create", "read", "update", "delete"],
  member: ["create", "read", "update", "delete"],
  invitation: ["create", "read", "update", "delete"]
} as const;

const ac = createAccessControl(statement);

const owner = ac.newRole({
  organization: ["create", "read", "update", "delete"],
  member: ["create", "read", "update", "delete"],
  invitation: ["create", "read", "update", "delete"]
});

const admin = ac.newRole({
  organization: ["read", "update"],
  member: ["create", "read", "update", "delete"],
  invitation: ["create", "read", "update", "delete"]
});

const operations = ac.newRole({
  organization: ["read"],
  member: ["read"],
  invitation: ["read"]
});

const support = ac.newRole({
  organization: ["read"],
  member: ["read"],
  invitation: ["read"]
});

const analyst = ac.newRole({
  organization: ["read"],
  member: ["read"],
  invitation: ["read"]
});

const member = ac.newRole({
  organization: ["read"],
  member: ["read"],
  invitation: ["read"]
});

export const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3001",
    trustedOrigins: ["http://localhost:3000", "http://localhost:3002", "http://localhost:3003", "http://localhost:3004"],
    database: prismaAdapter(prisma, {
        provider: "postgresql", 
    }),
    emailAndPassword: {
        enabled: true,
        autoSignIn: true,
    },
    plugins: [
        passkey(),
        organization({
          ac,
          roles: {
            owner,
            admin,
            operations,
            support,
            analyst,
            member
          }
        })
    ]
});
