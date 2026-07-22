import { prisma } from './auth';

async function main() {
  try {
    console.log('--- OPTIMIZED DATABASE SEARCH START ---');
    const terms = ['Alexander', 'Birchwood', '4242', '98101'];

    // Define target tables and columns to search
    const targets: Record<string, string[]> = {
      user: ['name', 'email'],
      userAddress: ['county', 'town', 'address'],
      order: ['customerName', 'deliveryAddress', 'guestEmail', 'guestPhone', 'cardBrand', 'cardLast4'],
      wishlist: [],
      cartItem: [],
      conversation: [],
      chatMessage: ['content']
    };

    for (const [table, columns] of Object.entries(targets)) {
      if (columns.length === 0) continue;
      
      const orConditions = columns.flatMap(col => 
        terms.map(term => ({
          [col]: { contains: term, mode: 'insensitive' }
        }))
      );

      // @ts-ignore
      const results = await prisma[table].findMany({
        where: {
          OR: orConditions
        }
      });

      if (results.length > 0) {
        console.log(`[MATCH] Found ${results.length} record(s) in table "${table}":`);
        console.log(JSON.stringify(results, null, 2));
      }
    }

    console.log('--- OPTIMIZED DATABASE SEARCH END ---');
  } catch (err: any) {
    console.error('Error:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
