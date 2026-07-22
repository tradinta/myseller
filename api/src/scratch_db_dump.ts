import { prisma } from './auth';

async function main() {
  try {
    console.log('--- DB DUMP START ---');
    
    const users = await prisma.user.findMany();
    console.log(`Users (${users.length}):`, JSON.stringify(users, null, 2));

    const addresses = await prisma.userAddress.findMany();
    console.log(`Addresses (${addresses.length}):`, JSON.stringify(addresses, null, 2));

    const orders = await prisma.order.findMany();
    console.log(`Orders (${orders.length}):`, JSON.stringify(orders, null, 2));

    const wallets = await prisma.wallet.findMany();
    console.log(`Wallets (${wallets.length}):`, JSON.stringify(wallets, null, 2));

    console.log('--- DB DUMP END ---');
  } catch (err: any) {
    console.error('Error executing db dump:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
