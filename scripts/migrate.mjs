// Applies db/schema.sql (idempotent). Usage: DATABASE_URL=... node scripts/migrate.mjs   (or put it in .env.local)
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { loadEnv } from './env.mjs';
loadEnv();
const sql = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'db', 'schema.sql'), 'utf8');
const c = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || '') ? false : { rejectUnauthorized: false } });
await c.connect();
await c.query(sql);
await c.end();
console.log('Schema applied.');
