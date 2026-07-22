import { Pool, neonConfig } from '@neondatabase/serverless';
import 'dotenv/config';
import ws from 'ws';

neonConfig.webSocketConstructor = ws;

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  console.log("Dropping and recreating public schema...");
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  console.log("Schema reset.");
  await pool.end();
}
main();
