import { prisma } from './auth';

async function main() {
  try {
    const addresses = await prisma.userAddress.findMany();
    console.log('Addresses:', JSON.stringify(addresses, null, 2));
    
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true
      }
    });
    console.log('Users:', JSON.stringify(users, null, 2));
  } catch (err: any) {
    console.error('Error querying DB:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
