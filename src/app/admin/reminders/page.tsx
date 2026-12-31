import { SITE_URL } from '@/lib/site';
import { monthBoard } from '@/lib/data';
import { trackingMonth, monthLabel, naira, whatsappLink, displayPhone, dueDate } from '@/lib/core';
import { getSettings } from '@/lib/settings';
import { sendReminders } from '../actions';
import { Flash } from '@/components/Flash';

export default async function Reminders({ searchParams }: { searchParams: { msg?: string; err?: string } }) {
  const month = trackingMonth();
  const [board, s] = await Promise.all([monthBoard(month), getSettings()]);
  const unpaid = board.filter((b) => b.status === 'unpaid');
  const due = new Date(dueDate(month, s.due_day) + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  return (
    <>
      <Flash sp={searchParams} />
      <h1 className="h1">Payment reminders · {monthLabel(month)}</h1>
      <p className="mt-2 text-lg">{unpaid.length} {unpaid.length === 1 ? 'member has' : 'members have'} not paid or uploaded a receipt this month.</p>
      {unpaid.length > 0 && (
        <>
          <form action={sendReminders} className="mt-4"><button className="btn-primary btn-big max-w-xl">Send an in-app reminder to all {unpaid.length}</button></form>
          <p className="mt-6 text-lg">Or remind each one on WhatsApp (opens a ready message):</p>
          <table className="table mt-3"><thead><tr><th scope="col">Member</th><th scope="col">Phone</th><th scope="col">Plan</th><th scope="col">WhatsApp</th></tr></thead>
            <tbody>{unpaid.map((b) => (
              <tr key={b.id}><td data-label="Member">{b.full_name} ({b.member_no})</td><td data-label="Phone">{displayPhone(b.phone)}</td><td data-label="Plan">{b.plan_kobo ? naira(b.plan_kobo) : '—'}</td>
                <td data-label="Remind"><a className="btn-secondary btn-sm" target="_blank" rel="noopener noreferrer"
                  href={whatsappLink(b.phone, `Hello ${b.full_name.split(' ')[0]}, a gentle reminder from She2Stardom Cooperative: your ${b.plan_kobo ? naira(b.plan_kobo) + ' ' : ''}contribution for ${monthLabel(month)} is due by ${due}. Use your Member ID ${b.member_no} as the narration, then upload your receipt at ${SITE_URL}. Thank you!`)}>Remind on WhatsApp</a></td></tr>))}</tbody></table>
        </>
      )}
    </>
  );
}
