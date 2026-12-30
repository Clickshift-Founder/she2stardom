import { LogoMark, Sparkles } from './Logo';

const PILLARS = ['Save', 'Access loans', 'Grow your business', 'Health insurance', 'Sisterhood'];

/** Sign-in and first-visit pages: a rich hero with the cooperative's promise, content in a card that overlaps it. */
export function PublicShell({ title, intro, children, after }: { title: string; intro?: React.ReactNode; children: React.ReactNode; after?: React.ReactNode }) {
  return (
    <div className="min-h-screen soft-bg">
      <header className="hero-bg relative overflow-hidden pb-24 pt-safe text-white">
        <Sparkles className="pointer-events-none absolute -right-6 top-4 h-28 w-48 opacity-90" />
        <div className="pointer-events-none absolute -left-16 bottom-0 h-48 w-48 rounded-full bg-rose/30 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-lg px-5 pt-8">
          <div className="flex items-center gap-3">
            <LogoMark size={48} className="drop-shadow-lg" />
            <div>
              <p className="font-display text-2xl leading-none">She2Stardom</p>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-light">Cooperative</p>
            </div>
          </div>
          <p className="mt-8 font-display text-[2.4rem] leading-[1.05]">By Women,<br /><span className="italic text-gold-light">For Women.</span></p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="What members get">
            {PILLARS.map((p) => <li key={p} className="rounded-full bg-white/15 px-3 py-1.5 text-base font-semibold ring-1 ring-white/20 backdrop-blur">{p}</li>)}
          </ul>
        </div>
      </header>
      <main id="main" className="relative mx-auto -mt-16 max-w-lg px-4 pb-12">
        <div className="card rise p-6">
          <h1 className="h1">{title}</h1>
          {intro && <div className="mt-2 text-lg muted">{intro}</div>}
          <div className="mt-6">{children}</div>
        </div>
        {after && <div className="mt-5 space-y-4">{after}</div>}
        <p className="mt-8 text-center text-base muted">A Strong Women Network initiative · Creating a world where every woman thrives.</p>
      </main>
    </div>
  );
}
