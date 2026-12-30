'use client';
// Shown instead of a blank "Application error" page. The real cause is in the Vercel logs (Deployments → Logs).
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="mx-auto max-w-xl px-5 py-16 text-center">
      <h1 className="text-3xl font-extrabold text-plum-dark">Something went wrong</h1>
      <p className="mt-4 text-lg">Please try again in a moment. If it keeps happening, contact the admin.</p>
      <button type="button" onClick={reset} className="btn-primary btn-big mt-8">Try again</button>
    </main>
  );
}
