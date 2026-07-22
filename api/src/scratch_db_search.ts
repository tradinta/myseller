import { prisma } from './auth';

async function main() {
  try {
    console.log('--- DATABASE SEARCH START ---');
    const searchTerms = ['Alexander', 'Birchwood', '4242', '98101'];

    // Get all tables and their columns with casting to TEXT
    const tables: any = await prisma.$queryRaw`
      SELECT 
        CAST(table_name AS TEXT) as table_name, 
        CAST(column_name AS TEXT) as column_name, 
        CAST(data_type AS TEXT) as data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'public' AND data_type IN ('text', 'character varying');
    `;

    console.log(`Searching through ${tables.length} text columns...`);

    for (const col of tables) {
      const { table_name, column_name } = col;
      for (const term of searchTerms) {
        try {
          const query = `SELECT count(*)::integer FROM "${table_name}" WHERE "${column_name}" ILIKE '%${term}%'`;
          const countRes: any = await prisma.$queryRawUnsafe(query);
          const count = Number(countRes[0]?.count || 0);
          if (count > 0) {
            console.log(`[MATCH] Found ${count} row(s) in table "${table_name}", column "${column_name}" matching "${term}"`);
            const rows: any = await prisma.$queryRawUnsafe(`SELECT * FROM "${table_name}" WHERE "${column_name}" ILIKE '%${term}%'`);
            console.log(JSON.stringify(rows, null, 2));
          }
        } catch (colErr: any) {
          // Ignore columns/tables that might cause errors
        }
      }
    }
    console.log('--- DATABASE SEARCH END ---');
  } catch (err: any) {
    console.error('Error during db search:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
