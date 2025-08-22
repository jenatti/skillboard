import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "owner@example.com" },
    update: {},
    create: { email: "owner@example.com", passwordHash: null }
  });

  const org = await prisma.organization.create({ data: { name: "Acme Inc." } });
  await prisma.membership.create({ data: { userId: user.id, orgId: org.id, role: "OWNER" } });
  await prisma.project.create({ data: { orgId: org.id, name: "Welcome Project" } });

  console.log({ user: user.email, org: org.name });
}

main().finally(() => prisma.$disconnect());
