/* eslint-disable no-console */
import 'dotenv/config';
import { PrismaClient, Role } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

// --- Quick knobs (override via env if you like)
const ORGS = [
  { id: process.env.SEED_ORG1_ID ?? 'org_acme',   name: process.env.SEED_ORG1_NAME ?? 'Acme'   },
  { id: process.env.SEED_ORG2_ID ?? 'org_globex', name: process.env.SEED_ORG2_NAME ?? 'Globex' },
];

const PASSWORD = process.env.SEED_PASSWORD ?? 'test';
const EMAIL_DOMAIN = process.env.SEED_EMAIL_DOMAIN ?? 'example.com';

type SeedUserSpec = {
  key: string; // used to build email
  roleByOrg: Record<string, Role>; // orgId -> role
};

const USERS: SeedUserSpec[] = [
  { key: 'olivia.owner',   roleByOrg: { org_acme: 'OWNER',  org_globex: 'ADMIN'  } },
  { key: 'adam.admin',     roleByOrg: { org_acme: 'ADMIN',  org_globex: 'MEMBER' } },
  { key: 'mona.member',    roleByOrg: { org_acme: 'MEMBER'                    }   },
  { key: 'gary.guest',     roleByOrg: {                         org_globex: 'MEMBER' } },
];

const PROJECTS_BY_ORG: Record<string, string[]> = {
  org_acme:   ['Onboarding Revamp', 'Billing Pipeline'],
  org_globex: ['Data Sync', 'Customer Portal'],
};

const INVITES_BY_ORG: Record<string, { email: string; role: Role }[]> = {
  org_acme:   [{ email: `invited.acme@${EMAIL_DOMAIN}`, role: 'MEMBER' }],
  org_globex: [{ email: `invited.globex@${EMAIL_DOMAIN}`, role: 'ADMIN' }],
};

async function main() {
  console.log('🔄 Seeding…');

  // 1) Upsert orgs
  for (const org of ORGS) {
    await prisma.organization.upsert({
      where: { id: org.id },
      create: { id: org.id, name: org.name },
      update: { name: org.name },
    });
  }

  // 2) Upsert users with hashed password
  const hash = await argon2.hash(PASSWORD);
  const userMap: Record<string, string> = {}; // key -> userId

  for (const u of USERS) {
    const email = `${u.key}@${EMAIL_DOMAIN}`;
    const user = await prisma.user.upsert({
      where: { email },
      create: { email, passwordHash: hash, emailVerified: true },
      update: { passwordHash: hash, emailVerified: true },
      select: { id: true, email: true },
    });
    userMap[u.key] = user.id;

    // memberships per declared org
    for (const [orgId, role] of Object.entries(u.roleByOrg)) {
      await prisma.membership.upsert({
        where: { userId_orgId: { userId: user.id, orgId } },
        create: { userId: user.id, orgId, role },
        update: { role },
      });
    }
  }

  // 3) Projects per org
  for (const [orgId, names] of Object.entries(PROJECTS_BY_ORG)) {
    for (const name of names) {
      await prisma.project.upsert({
        where: { id: `${orgId}:${name}` },
        create: { id: `${orgId}:${name}`, orgId, name },
        update: { name },
      });
    }
  }

  // 4) Pending invites (no usedAt so smoke-invites can pick them up if you add a fetch step)
  for (const [orgId, arr] of Object.entries(INVITES_BY_ORG)) {
    for (const inv of arr) {
      // token can be any placeholder; real flows will replace/sign
      const token = `seed_${orgId}_${inv.email}`;
      await prisma.invite.upsert({
        where: { token },
        create: {
          orgId,
          email: inv.email,
          role: inv.role,
          token,
          usedAt: null,
        },
        update: {
          email: inv.email,
          role: inv.role,
          usedAt: null,
        },
      });
    }
  }

  // 5) A few audit logs per org (illustrative)
  for (const org of ORGS) {
    await prisma.auditLog.createMany({
      data: [
        { orgId: org.id, action: 'ORG_SEEDED', entity: 'Organization', entityId: org.id },
        { orgId: org.id, action: 'PROJECT_CREATED', entity: 'Project', entityId: `${org.id}:${PROJECTS_BY_ORG[org.id][0]}` },
      ],
      skipDuplicates: true,
    });
  }

  // 6) Create superuser if env vars are set
  const superuserEmail = process.env.SEED_SUPERUSER_EMAIL;
  const superuserPassword = process.env.SEED_SUPERUSER_PASSWORD;
  
  if (superuserEmail) {
    const superuserHash = await argon2.hash(superuserPassword || 'P@ssw0rd!');
    await prisma.user.upsert({
      where: { email: superuserEmail },
      create: { 
        email: superuserEmail, 
        passwordHash: superuserHash, 
        emailVerified: true, 
        platformRole: 'SUPERUSER' 
      },
      update: { 
        platformRole: 'SUPERUSER', 
        passwordHash: superuserHash 
      },
    });
    console.log(`👑 Superuser created/updated: ${superuserEmail}`);
  }

  console.log('✅ Seed complete.');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });