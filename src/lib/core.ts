// Pure rules (no database, no framework) so they can be tested on their own: tests/core.test.ts.

/** Nigerian phone → 234XXXXXXXXXX, or null if it isn't one. Accepts 0803…, 803…, +234 803…, 234803…. */
export function normalisePhone(input: string): string | null {
  let d = String(input || '').replace(/\D/g, '');
  if (d.startsWith('2340')) d = '234' + d.slice(4);
  if (d.startsWith('234')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  if (!/^[789]\d{9}$/.test(d)) return null;
  return '234' + d;
}

/** Stand-in numbers given to imported members who had no phone (0700 000 0001…); an admin replaces them. */
export const PLACEHOLDER_PREFIX = '2347000000';
export const isPlaceholderPhone = (p: string) => p.startsWith(PLACEHOLDER_PREFIX);

/** 2348031234567 → 0803 123 4567 */
export function displayPhone(p: string): string {
  const d = p.startsWith('234') ? '0' + p.slice(3) : p;
  return d.replace(/^(\d{4})(\d{3})(\d+)$/, '$1 $2 $3');
}

/** The month (YYYY-MM) in Lagos time. */
export function lagosMonth(ms: number = Date.now()): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit' }).formatToParts(new Date(ms));
  return `${parts.find((p) => p.type === 'year')!.value}-${parts.find((p) => p.type === 'month')!.value}`;
}

/** The cooperative starts tracking contributions in January 2027 (founder, 2026-12-30): nothing before it is due or shown. */
export const START_MONTH = '2027-01';
export const START_DATE = '2027-01-01';
/** The month the app works in: this month in Lagos, but never before START_MONTH. */
export function trackingMonth(ms: number = Date.now()): string {
  const m = lagosMonth(ms);
  return m < START_MONTH ? START_MONTH : m;
}

/** Today (YYYY-MM-DD) in Lagos time. */
export function lagosDate(ms: number = Date.now()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
}

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** The due date (YYYY-MM-DD) for a month; a due day past the month's end falls on its last day. */
export function dueDate(month: string, dueDay: number): string {
  const [y, m] = month.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${month}-${String(Math.min(Math.max(1, dueDay), last)).padStart(2, '0')}`;
}

/**
 * Months in a row with an approved payment, counting back from this month (if paid) or last month.
 * A month not yet paid but still current doesn't break the streak.
 */
export function consecutiveMonths(paidMonths: Iterable<string>, current: string): number {
  const paid = new Set(paidMonths);
  let m = paid.has(current) ? current : addMonths(current, -1);
  let n = 0;
  while (paid.has(m)) { n++; m = addMonths(m, -1); }
  return n;
}

export type MonthStatus = 'paid' | 'pending' | 'unpaid';
export function monthStatus(rows: { month: string; status: string }[], month: string): MonthStatus {
  if (rows.some((r) => r.month === month && r.status === 'approved')) return 'paid';
  if (rows.some((r) => r.month === month && r.status === 'pending')) return 'pending';
  return 'unpaid';
}

export function naira(kobo: number | string | bigint): string {
  const n = Number(kobo) / 100;
  return '₦' + n.toLocaleString('en-NG', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

/** "5,000" / "₦5000" / "5000.50" → kobo, or null. */
export function parseNaira(input: string): number | null {
  const s = String(input || '').replace(/[₦,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const k = Math.round(Number(s) * 100);
  return k > 0 ? k : null;
}

export const isPin = (p: string) => /^\d{4}$/.test(p);

/** Plain YYYY-MM-DD that is a real calendar date. */
export function validDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function memberNo(n: number): string { return 'S2S-' + String(n).padStart(3, '0'); }
export function receiptNo(month: string, id: number | string): string { return `S2S-${month.replace('-', '')}-${String(id).padStart(4, '0')}`; }

/** wa.me link; phone as 234… */
export function whatsappLink(phone: string, text: string): string {
  return `https://wa.me/${String(phone).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}

/** First bytes of an upload → its real type, or null if not an accepted receipt type. */
export function sniffMime(b: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf' | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'application/pdf';
  return null;
}

// ── Registration and shares (2026-12-30) ──
export const RELATIONSHIPS = ['Mother', 'Daughter', 'Sister'] as const;
export const ID_TYPES = ['National ID (NIN)', 'International passport', "Driver's licence", "Voter's card"] as const;
export function regRef(id: number | string): string { return 'REG-' + String(id).padStart(4, '0'); }

/** YYYY-MM-DD plus n calendar months (the 31st becomes the month's last day). */
export function addMonthsToDate(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  const t = new Date(Date.UTC(y, m - 1 + n, Math.min(d, last)));
  return t.toISOString().slice(0, 10);
}

/**
 * Shares: every member must buy at least one unit. Buying at least one within `months` of joining earns the share-capital bonus;
 * after that there is no bonus, and one unit is taken from her savings if she still has none.
 */
export function sharesStatus(o: { units: number; unitKobo: number; paidUnits: number; joinedOn: string; months: number; today: string }) {
  const units = Math.max(1, o.units);
  const deadline = addMonthsToDate(o.joinedOn, o.months);
  const open = o.today <= deadline;
  const remainingUnits = Math.max(0, units - o.paidUnits);
  return {
    units, totalKobo: units * o.unitKobo, paidUnits: o.paidUnits, paidKobo: o.paidUnits * o.unitKobo,
    remainingUnits, remainingKobo: remainingUnits * o.unitKobo, deadline, open,
    bonus: o.paidUnits > 0 && open ? 'on track' : o.paidUnits > 0 ? 'bought' : open ? 'not yet' : 'missed',
    needsDeduction: !open && o.paidUnits === 0,
  };
}
