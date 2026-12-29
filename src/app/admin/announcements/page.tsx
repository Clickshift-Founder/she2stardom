import { q } from '@/lib/db';
import { postAnnouncement, hideAnnouncement } from '../actions';
import { Flash } from '@/components/Flash';

export default async function Announcements({ searchParams }: { searchParams: { msg?: string; err?: string } }) {
  const rows = await q<{ id: number; title: string; body: string; created_at: string }>('SELECT id, title, body, created_at FROM announcements WHERE NOT hidden ORDER BY created_at DESC LIMIT 30');
  return (
    <>
      <Flash sp={searchParams} />
      <h1 className="h1">Announcements</h1>
      <form action={postAnnouncement} className="card mt-5 max-w-2xl space-y-4">
        <div><label className="label" htmlFor="title">Title</label><input id="title" name="title" className="input" maxLength={120} required /></div>
        <div><label className="label" htmlFor="body">Message</label><textarea id="body" name="body" rows={5} className="input py-3" maxLength={3000} required /></div>
        <button className="btn-primary btn-big">Post announcement</button>
      </form>
      <ul className="mt-8 space-y-3">
        {rows.map((a) => (
          <li key={a.id} className="card">
            <p className="text-xl font-bold">{a.title}</p><p className="mt-1 whitespace-pre-line">{a.body}</p>
            <p className="mt-2 muted">{new Date(Number(a.created_at)).toLocaleString('en-GB', { timeZone: 'Africa/Lagos' })}</p>
            <form action={hideAnnouncement} className="mt-3"><input type="hidden" name="id" value={a.id} /><button className="btn-secondary min-h-[44px] px-4 py-2 text-base">Remove</button></form>
          </li>
        ))}
      </ul>
    </>
  );
}
