import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isPlaceholderPhone, normalisePhone, displayPhone, addMonths, dueDate, consecutiveMonths, monthStatus, parseNaira, naira, validDate, memberNo, receiptNo, sniffMime, lagosMonth } from '../src/lib/core.ts';

test('phones', () => {
  for (const p of ['08031234567', '8031234567', '+234 803 123 4567', '2348031234567', '23408031234567']) assert.equal(normalisePhone(p), '2348031234567');
  assert.equal(normalisePhone('12345'), null);
  assert.equal(normalisePhone('06031234567'), null);
  assert.equal(displayPhone('2348031234567'), '0803 123 4567');
  assert.equal(isPlaceholderPhone(normalisePhone('0700 000 0007')!), true);
  assert.equal(isPlaceholderPhone('2348031234567'), false);
});
test('months', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2027-01', -1), '2026-12');
  assert.equal(addMonths('2026-03', -15), '2024-12');
  assert.equal(dueDate('2027-02', 30), '2027-02-28');
  assert.equal(dueDate('2028-02', 30), '2028-02-29');
  assert.equal(dueDate('2027-01', 28), '2027-01-28');
  assert.match(lagosMonth(), /^\d{4}-\d{2}$/);
  assert.equal(lagosMonth(Date.UTC(2026, 11, 31, 23, 30)), '2027-01');   // 00:30 in Lagos on 1 Jan
});
test('streak', () => {
  assert.equal(consecutiveMonths(['2026-10', '2026-11', '2026-12'], '2026-12'), 3);
  assert.equal(consecutiveMonths(['2026-10', '2026-11'], '2026-12'), 2);            // this month not paid yet: still counts
  assert.equal(consecutiveMonths(['2026-09', '2026-11'], '2026-12'), 1);            // gap breaks it
  assert.equal(consecutiveMonths([], '2026-12'), 0);
  assert.equal(consecutiveMonths(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'], '2026-12'), 6);
});
test('status', () => {
  const rows = [{ month: '2026-12', status: 'rejected' }, { month: '2026-12', status: 'pending' }];
  assert.equal(monthStatus(rows, '2026-12'), 'pending');
  assert.equal(monthStatus([...rows, { month: '2026-12', status: 'approved' }], '2026-12'), 'paid');
  assert.equal(monthStatus([{ month: '2026-12', status: 'rejected' }], '2026-12'), 'unpaid');
});
test('money and ids', () => {
  assert.equal(parseNaira('₦5,000'), 500000);
  assert.equal(parseNaira('5000.5'), 500050);
  assert.equal(parseNaira('abc'), null);
  assert.equal(parseNaira('0'), null);
  assert.equal(naira(500000), '₦5,000');
  assert.equal(validDate('2026-02-30'), false);
  assert.equal(validDate('1980-07-14'), true);
  assert.equal(memberNo(7), 'S2S-007');
  assert.equal(receiptNo('2026-12', 42), 'S2S-202612-0042');
});
test('upload types', () => {
  assert.equal(sniffMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
  assert.equal(sniffMime(new TextEncoder().encode('%PDF-1.7')), 'application/pdf');
  assert.equal(sniffMime(new TextEncoder().encode('<html>')), null);
});

import { addMonthsToDate, sharesStatus, regRef } from '../src/lib/core.ts';
test('shares window and totals', () => {
  assert.equal(addMonthsToDate('2026-08-31', 6), '2027-02-28');
  assert.equal(addMonthsToDate('2026-12-30', 6), '2027-06-30');
  const base = { units: 3, unitKobo: 1_000_000, joinedOn: '2026-12-30', months: 6 };
  const a = sharesStatus({ ...base, paidUnits: 0, today: '2027-01-15' });
  assert.equal(a.totalKobo, 3_000_000); assert.equal(a.remainingUnits, 3); assert.equal(a.open, true); assert.equal(a.needsDeduction, false);
  const b = sharesStatus({ ...base, paidUnits: 0, today: '2027-07-01' });
  assert.equal(b.open, false); assert.equal(b.needsDeduction, true); assert.equal(b.bonus, 'missed');
  const c = sharesStatus({ ...base, paidUnits: 1, today: '2027-07-01' });
  assert.equal(c.needsDeduction, false); assert.equal(c.remainingKobo, 2_000_000);
  assert.equal(regRef(12), 'REG-0012');
});

import { trackingMonth, START_MONTH } from '../src/lib/core.ts';
test('tracking starts January 2027', () => {
  assert.equal(START_MONTH, '2027-01');
  assert.equal(trackingMonth(Date.UTC(2026, 11, 30, 12)), '2027-01');
  assert.equal(trackingMonth(Date.UTC(2027, 2, 5, 12)), '2027-03');
});
