import Link from 'next/link';

/** Page header: the cooperative's name and promise, as in the founder's brief. */
export function Brand({ compact = false, right }: { compact?: boolean; right?: React.ReactNode }) {
  return (
    <header className="bg-plum text-white">
      <div className="mx-auto flex max-w-3xl items-start justify-between gap-4 px-5 py-5">
        <div>
          <Link href="/dashboard" className="text-2xl font-extrabold text-white no-underline sm:text-3xl">She2Stardom Cooperative</Link>
          {!compact && (
            <>
              <p className="mt-1 text-xl font-semibold text-gold-light">By Women, For Women.</p>
              <p className="mt-1 text-lg text-white/90">Savings. Business Trainings. Loans. Health Insurance. Sisterhood.</p>
            </>
          )}
        </div>
        {right}
      </div>
      <div className="h-1.5 bg-gold" aria-hidden="true" />
    </header>
  );
}

export function Shell({ children, compact, right }: { children: React.ReactNode; compact?: boolean; right?: React.ReactNode }) {
  return (
    <>
      <Brand compact={compact} right={right} />
      <main id="main" className="mx-auto max-w-3xl px-5 py-6">{children}</main>
    </>
  );
}
