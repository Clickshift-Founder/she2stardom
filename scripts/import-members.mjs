// Imports members from an Excel sheet. The sheet stays OUTSIDE the repo (it holds names, phones and dates of birth).
//   node scripts/import-members.mjs "C:\path\members.xlsx"            → checks only, changes nothing
//   node scripts/import-members.mjs "C:\path\members.xlsx" --apply    → adds the members
// Columns are found by their header (any order): a name column ("Full name…"), a phone column ("Phone…") and
// "Date of Birth". Optional: "Plan" (an existing plan name). Rows without a valid phone are skipped and listed.
// Existing phone numbers are left alone (re-running is safe).
// --fake-phones: rows with no phone get a stand-in number (0700 000 0001, 0700 000 0002, …) that an admin replaces later in
//   Members → Edit (the list shows "Real number needed"). A member with a stand-in number cannot sign in until then.
//   A member already imported with a stand-in number is recognised by name + date of birth, so re-running adds no duplicates.
import ExcelJS from 'exceljs';
import pg from 'pg';
import { loadEnv } from './env.mjs';

const file = process.argv[2];
const apply = process.argv.includes('--apply');
const fakePhones = process.argv.includes('--fake-phones');
if (!file) { console.error('Usage: node scripts/import-members.mjs <file.xlsx> [--apply]'); process.exit(1); }

function phone(input) {
  let d = String(input ?? '').replace(/\D/g, '');
  if (d.startsWith('2340')) d = '234' + d.slice(4);
  if (d.startsWith('234')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  return /^[789]\d{9}$/.test(d) ? '234' + d : null;
}
function dob(v) {
  if (v instanceof Date && !isNaN(v)) return new Date(v.getTime() + 12 * 3600e3).toISOString().slice(0, 10);   // Excel dates arrive at UTC midnight
  const s = String(v ?? '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);                   // Nigerian order: day/month/year
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}
const text = (v) => (v && typeof v === 'object' ? (v.text ?? v.result ?? (v.richText ? v.richText.map((r) => r.text).join('') : '')) : v ?? '').toString().replace(/\s+/g, ' ').trim();
const titleCase = (s) => s.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, (c) => c.toUpperCase());

const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile(file);
const ws = wb.worksheets[0];
const head = {};
ws.getRow(1).eachCell((c, i) => {
  const h = text(c.value).toLowerCase();
  if (/name/.test(h) && !head.name) head.name = i;
  else if (/phone|mobile|number|whatsapp/.test(h) && !head.phone) head.phone = i;
  else if (/birth|dob/.test(h) && !head.dob) head.dob = i;
  else if (/plan/.test(h) && !head.plan) head.plan = i;
});
if (!head.name || !head.dob) { console.error('The first row needs a name column and a "Date of Birth" column.'); process.exit(1); }
if (!head.phone && !fakePhones) console.log('No phone column found: every member needs a phone number to sign in. Add a "Phone number" column, or run with --fake-phones.');

const rows = [], problems = [];
ws.eachRow((row, r) => {
  if (r === 1) return;
  const name = titleCase(text(row.getCell(head.name).value));
  const rawDob = row.getCell(head.dob).value;
  if (!name && !rawDob) return;
  const p = head.phone ? phone(text(row.getCell(head.phone).value)) : null;
  const d = dob(rawDob);
  const why = [!name && 'no name', !p && !fakePhones && 'no valid phone', !d && 'no valid date of birth'].filter(Boolean);
  if (why.length) problems.push(`row ${r} (${name.split(' ')[0] || '?'}): ${why.join(', ')}`);
  else rows.push({ name, phone: p, dob: d, plan: head.plan ? text(row.getCell(head.plan).value) : '' });
});
console.log(`${rows.length} ready, ${problems.length} skipped${fakePhones ? `, ${rows.filter((r) => !r.phone).length} will get a stand-in phone number` : ''}.`);
for (const x of problems) console.log('  skipped ' + x);
const seen = new Set();
for (const r of rows) { if (!r.phone) continue; if (seen.has(r.phone)) { console.error(`The same phone number appears twice (${r.name.split(' ')[0]}). Fix the sheet first.`); process.exit(1); } seen.add(r.phone); }
if (!apply) { console.log(rows.length ? 'Nothing changed. Run again with --apply to add them.' : 'Nothing to add.'); process.exit(0); }

loadEnv();
const c = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false } });
await c.connect();
const month = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7);
let added = 0, existed = 0;
try {
  await c.query('BEGIN');
  await c.query('LOCK TABLE members IN SHARE ROW EXCLUSIVE MODE');
  const plans = new Map((await c.query('SELECT id, lower(name) AS n FROM plans')).rows.map((p) => [p.n, p.id]));
  let n = (await c.query(`SELECT COALESCE(MAX(substring(member_no from '[0-9]+$')::int), 0) AS n FROM members`)).rows[0].n;
  const PH = '2347000000';
  let fake = Number((await c.query(`SELECT COALESCE(MAX(substring(phone from 11)::int), 0) AS n FROM members WHERE phone LIKE '${PH}%'`)).rows[0].n);
  for (const r of rows) {
    const ex = r.phone
      ? await c.query('SELECT 1 FROM members WHERE phone = $1', [r.phone])
      : await c.query(`SELECT 1 FROM members WHERE lower(full_name) = lower($1) AND dob = $2`, [r.name, r.dob]);
    if (ex.rows.length) { existed++; continue; }
    if (!r.phone) { fake++; r.phone = PH + String(fake).padStart(3, '0'); }
    n++;
    await c.query(`INSERT INTO members (member_no, full_name, phone, dob, plan_id, joined_month, created_at, updated_at, source) VALUES ($1,$2,$3,$4,$5,$6,$7,$7,'import')`,
      ['S2S-' + String(n).padStart(3, '0'), r.name, r.phone, r.dob, plans.get(r.plan.toLowerCase()) ?? null, month, Date.now()]);
    added++;
  }
  await c.query('COMMIT');
} catch (e) { await c.query('ROLLBACK'); throw e; } finally { await c.end(); }
console.log(`Added ${added}; ${existed} already there.`);
