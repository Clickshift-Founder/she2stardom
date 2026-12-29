export function MemberNav({ isAdmin }: { isAdmin: boolean }) {
  return (
    <nav aria-label="Account" className="flex flex-col items-end gap-2">
      {isAdmin && <a href="/admin" className="rounded-lg bg-gold px-3 py-2 text-base font-bold text-ink no-underline">Admin</a>}
      <a href="/profile" className="rounded-lg bg-white/15 px-3 py-2 text-base font-bold text-white no-underline">My profile</a>
      <form action="/logout" method="post"><button className="rounded-lg bg-white/15 px-3 py-2 text-base font-bold text-white">Sign out</button></form>
    </nav>
  );
}
