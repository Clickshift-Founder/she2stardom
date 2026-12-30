// Creates (or resets) the test account used to try the app: an ADMIN, so both the member side and the admin side can be tested.
//   node scripts/add-test-account.mjs
// Sign in with phone 0700 000 1999 and date of birth 1 January 2000, then create a PIN.
// Running it again resets the PIN (back to the date-of-birth step). Deactivate it in Members → Edit before real launch.
import pg from 'pg';
import { loadEnv } from './env.mjs';
loadEnv();
const PHONE = '2347000001999', NAME = 'Test Account', DOB = '2000-01-01';
const c = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false } });
await c.connect();
const ex = await c.query(`UPDATE members SET pin_hash = NULL, name_confirmed = FALSE, active = TRUE, role = 'admin', session_version = session_version + 1, updated_at = $2 WHERE phone = $1 RETURNING member_no`, [PHONE, Date.now()]);
if (ex.rows.length) console.log(`${ex.rows[0].member_no} (Test Account) reset.`);
else {
  const n = (await c.query(`SELECT COALESCE(MAX(substring(member_no from '[0-9]+$')::int), 0) + 1 AS n FROM members`)).rows[0].n;
  const month = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7);
  const no = 'S2S-' + String(n).padStart(3, '0');
  await c.query(`INSERT INTO members (member_no, full_name, phone, dob, role, joined_month, created_at, updated_at, source) VALUES ($1,$2,$3,$4,'admin',$5,$6,$6,'admin')`, [no, NAME, PHONE, DOB, month, Date.now()]);
  console.log(`${no} (Test Account) created.`);
}
console.log('Sign in with phone 0700 000 1999 and date of birth 1 January 2000.');
await c.end();
