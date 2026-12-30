// Gives a member admin access (the first admin is made this way; after that admins do it in Members → Edit).
//   node scripts/make-admin.mjs 08031234567
// If the phone isn't a member yet, add --name "Full Name" --dob 1985-04-12 to create her as an admin. Optional: --email you@x.com
import pg from 'pg';
import { loadEnv } from './env.mjs';
loadEnv();
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
let d = String(process.argv[2] || '').replace(/\D/g, '');
if (d.startsWith('234')) d = d.slice(3); if (d.startsWith('0')) d = d.slice(1);
if (!/^[789]\d{9}$/.test(d)) { console.error('Usage: node scripts/make-admin.mjs 08031234567 [--name "Full Name" --dob YYYY-MM-DD]'); process.exit(1); }
const phone = '234' + d;
const c = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false } });
await c.connect();
const email = arg('--email') ? String(arg('--email')).trim().toLowerCase() : null;
if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { console.error('That email address does not look right.'); process.exit(1); }
const r = await c.query(`UPDATE members SET role = 'admin', email = COALESCE($3, email), updated_at = $2 WHERE phone = $1 RETURNING member_no`, [phone, Date.now(), email]);
if (r.rows.length) console.log(`${r.rows[0].member_no} is now an admin.`);
else {
  const name = arg('--name'), dob = arg('--dob');
  if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(dob || '')) { console.error('No member has this phone. Add --name "Full Name" --dob YYYY-MM-DD to create one.'); await c.end(); process.exit(1); }
  const n = (await c.query(`SELECT COALESCE(MAX(substring(member_no from '[0-9]+$')::int), 0) + 1 AS n FROM members`)).rows[0].n;
  const month = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7);
  const no = 'S2S-' + String(n).padStart(3, '0');
  await c.query(`INSERT INTO members (member_no, full_name, phone, dob, email, role, joined_month, created_at, updated_at, source) VALUES ($1,$2,$3,$4,$5,'admin',$6,$7,$7,'admin')`, [no, name, phone, dob, email, month, Date.now()]);
  console.log(`${no} created as an admin. She signs in with this phone and her date of birth, then creates a PIN.`);
}
await c.end();
