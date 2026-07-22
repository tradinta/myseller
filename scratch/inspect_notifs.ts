import { prisma } from '../api/src/auth';

async function main() {
  console.log("=== ALL NOTIFICATIONS ===");
  const notifs = await prisma.notification.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10,
  });
  console.dir(notifs, { depth: null });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
