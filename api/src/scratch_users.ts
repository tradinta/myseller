import { prisma } from './auth';

async function main() {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true }
    });
    console.log('--- ALL USERS IN DB ---');
    console.log(JSON.stringify(users, null, 2));
    console.log('-----------------------');
  } catch (err: any) {
    console.error('Error:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
