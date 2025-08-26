/* eslint-disable no-console */
import 'dotenv/config';
import { PrismaClient, Role, SkillLevel, CertificationStatus, GoalStatus } from '@prisma/client';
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

// SkillBoard seed data
const SKILLS_BY_ORG: Record<string, { name: string; description?: string }[]> = {
  org_acme: [
    { name: 'JavaScript', description: 'Frontend and backend JavaScript development' },
    { name: 'React', description: 'React.js framework and ecosystem' },
    { name: 'Node.js', description: 'Server-side JavaScript development' },
    { name: 'TypeScript', description: 'Type-safe JavaScript development' },
    { name: 'Project Management', description: 'Agile and traditional project management' },
  ],
  org_globex: [
    { name: 'Python', description: 'Python programming and data science' },
    { name: 'Machine Learning', description: 'ML algorithms and frameworks' },
    { name: 'Data Analysis', description: 'Data analysis and visualization' },
    { name: 'SQL', description: 'Database querying and management' },
    { name: 'DevOps', description: 'CI/CD and infrastructure management' },
  ],
};

const TRAINING_GOALS_BY_ORG: Record<string, { title: string; description?: string; dueDate?: Date }[]> = {
  org_acme: [
    { title: 'Complete React Certification', description: 'Get certified in React development', dueDate: new Date('2024-12-31') },
    { title: 'Learn TypeScript', description: 'Master TypeScript for better code quality', dueDate: new Date('2024-11-30') },
    { title: 'Improve Project Management Skills', description: 'Enhance project management capabilities' },
  ],
  org_globex: [
    { title: 'Python Data Science Certification', description: 'Complete Python data science course', dueDate: new Date('2024-12-31') },
    { title: 'Machine Learning Fundamentals', description: 'Learn core ML concepts and algorithms', dueDate: new Date('2024-11-30') },
    { title: 'DevOps Best Practices', description: 'Master modern DevOps practices' },
  ],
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

  // 7) Create skills for each org
  console.log('🎯 Creating skills...');
  for (const [orgId, skills] of Object.entries(SKILLS_BY_ORG)) {
    for (const skill of skills) {
      await prisma.skill.upsert({
        where: { orgId_name: { orgId, name: skill.name } },
        create: { orgId, name: skill.name, description: skill.description },
        update: { description: skill.description },
      });
    }
  }

  // 8) Create training goals for each org
  console.log('🎯 Creating training goals...');
  for (const [orgId, goals] of Object.entries(TRAINING_GOALS_BY_ORG)) {
    for (const goal of goals) {
      const creatorId = userMap['olivia.owner']; // Use owner as creator
      await prisma.trainingGoal.upsert({
        where: { id: `${orgId}:${goal.title}` },
        create: { 
          id: `${orgId}:${goal.title}`,
          orgId, 
          title: goal.title, 
          description: goal.description,
          dueDate: goal.dueDate,
          createdBy: creatorId,
        },
        update: { 
          description: goal.description,
          dueDate: goal.dueDate,
        },
      });
    }
  }

  // 9) Assign some user skills
  console.log('🎯 Assigning user skills...');
  const skills = await prisma.skill.findMany();
  const skillMap: Record<string, string> = {};
  skills.forEach(skill => {
    skillMap[`${skill.orgId}:${skill.name}`] = skill.id;
  });

  // Assign skills to users
  const userSkills = [
    { userKey: 'olivia.owner', skillKey: 'org_acme:JavaScript', level: 'ADVANCED' as SkillLevel },
    { userKey: 'olivia.owner', skillKey: 'org_acme:React', level: 'EXPERT' as SkillLevel },
    { userKey: 'adam.admin', skillKey: 'org_acme:Node.js', level: 'INTERMEDIATE' as SkillLevel },
    { userKey: 'adam.admin', skillKey: 'org_acme:TypeScript', level: 'BEGINNER' as SkillLevel },
    { userKey: 'mona.member', skillKey: 'org_acme:JavaScript', level: 'BEGINNER' as SkillLevel },
    { userKey: 'gary.guest', skillKey: 'org_globex:Python', level: 'ADVANCED' as SkillLevel },
    { userKey: 'gary.guest', skillKey: 'org_globex:Machine Learning', level: 'INTERMEDIATE' as SkillLevel },
  ];

  for (const userSkill of userSkills) {
    const userId = userMap[userSkill.userKey];
    const skillId = skillMap[userSkill.skillKey];
    if (userId && skillId) {
      await prisma.userSkill.upsert({
        where: { userId_skillId: { userId, skillId } },
        create: { userId, skillId, level: userSkill.level },
        update: { level: userSkill.level },
      });
    }
  }

  // 10) Create some certifications
  console.log('🎯 Creating certifications...');
  const certifications = [
    { userKey: 'olivia.owner', name: 'React Developer Certification', status: 'APPROVED' as CertificationStatus },
    { userKey: 'adam.admin', name: 'Node.js Certification', status: 'PENDING' as CertificationStatus },
    { userKey: 'mona.member', name: 'JavaScript Fundamentals', status: 'REJECTED' as CertificationStatus },
    { userKey: 'gary.guest', name: 'Python Data Science', status: 'APPROVED' as CertificationStatus },
  ];

  for (const cert of certifications) {
    const userId = userMap[cert.userKey];
    if (userId) {
      const approverId = cert.status === 'APPROVED' ? userMap['olivia.owner'] : null;
      await prisma.certification.create({
        data: {
          userId,
          name: cert.name,
          status: cert.status,
          approvedBy: approverId,
          approvedAt: approverId ? new Date() : null,
        },
      });
    }
  }

  // 11) Assign some user goals
  console.log('🎯 Assigning user goals...');
  const goals = await prisma.trainingGoal.findMany();
  const userGoals = [
    { userKey: 'adam.admin', goalTitle: 'Complete React Certification', status: 'IN_PROGRESS' as GoalStatus },
    { userKey: 'mona.member', goalTitle: 'Learn TypeScript', status: 'NOT_STARTED' as GoalStatus },
    { userKey: 'gary.guest', goalTitle: 'Python Data Science Certification', status: 'COMPLETE' as GoalStatus },
  ];

  for (const userGoal of userGoals) {
    const userId = userMap[userGoal.userKey];
    const goal = goals.find(g => g.title === userGoal.goalTitle);
    if (userId && goal) {
      await prisma.userGoal.upsert({
        where: { userId_goalId: { userId, goalId: goal.id } },
        create: { 
          userId, 
          goalId: goal.id, 
          status: userGoal.status,
          completedAt: userGoal.status === 'COMPLETE' ? new Date() : null,
        },
        update: { 
          status: userGoal.status,
          completedAt: userGoal.status === 'COMPLETE' ? new Date() : null,
        },
      });
    }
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