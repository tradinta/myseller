import fs from 'fs';
import { Pool, neonConfig } from '@neondatabase/serverless';
import dotenv from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import ws from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, '../.env'), override: true });
dotenv.config({ path: resolve(__dirname, './.env'), override: true });

neonConfig.webSocketConstructor = ws;

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL env variable not found!");
    process.exit(1);
  }

  console.log("Connecting using connection string:", connectionString.substring(0, 45) + "...");
  const pool = new Pool({ connectionString });
  
  let sqlContent;
  try {
    sqlContent = fs.readFileSync(resolve(__dirname, 'migrate.sql'), 'utf8');
  } catch (err) {
    console.error("Could not read migrate.sql file", err);
    process.exit(1);
  }

  console.log("Executing full migration script via Serverless HTTP/WebSocket Pool...");

  try {
    const cleanLines = sqlContent.split('\n').filter(line => {
      const trimmed = line.trim();
      if (trimmed.includes('injected env')) return false;
      if (trimmed.includes('Loaded Prisma config')) return false;
      if (trimmed.includes('tip:')) return false;
      return true;
    });

    const cleanSql = cleanLines.join('\n');
    await pool.query(cleanSql);
    console.log("Migration script executed successfully over serverless pool!");
  } catch (e) {
    console.error("Migration execution error:", e);
  } finally {
    await pool.end();
  }
}

main();
