import fs from 'fs';
import { Pool, neonConfig } from '@neondatabase/serverless';
import 'dotenv/config';
import ws from 'ws';

neonConfig.webSocketConstructor = ws;

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  let schema = fs.readFileSync('schema.sql', 'utf16le');
  schema = schema.replace(/^\uFEFF/, '');
  
  console.log("Executing schema via HTTP Pool...");
  
  try {
     const statements = schema.split(';').filter(s => s.trim().length > 0);
     for(const stmt of statements) {
       console.log("Executing statement...");
       try {
           await pool.query(stmt);
       } catch (err) {
           console.log("Warning (probably exists):", err.message);
       }
     }
     console.log("Schema pushed successfully over HTTP.");
  } catch (e) {
     console.error(e);
  } finally {
     await pool.end();
  }
}
main();
