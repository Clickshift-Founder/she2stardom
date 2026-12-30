'use client';
import { useEffect, useState } from 'react';
import { Download, Share, PlusSquare, X, Smartphone } from 'lucide-react';

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/**
 * "Get the app" card. Android / Chrome: one tap opens the install prompt. iPhone / iPad (Safari has no prompt): shows the
 * two steps, Share → Add to Home Screen. Hidden once installed (standalone) or after "Not now" (for 14 days).
 */
export function InstallApp({ variant = 'card' }: { variant?: 'card' | 'light' }) {
  const [prompt, setPrompt] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);
  const [steps, setSteps] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone;
    const snoozed = Number(localStorage.getItem('s2s-install-snooze') || 0) > Date.now();
    if (standalone || snoozed) return;
    const ua = navigator.userAgent;
    const isIos = /iphone|ipad|ipod/i.test(ua) || (ua.includes('Macintosh') && 'ontouchend' in document);
    setIos(isIos);
    if (isIos) setShow(true);
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as BIP); setShow(true); };
    const onInstalled = () => setShow(false);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    // Android browsers without the prompt (e.g. some in-app browsers): still offer the manual steps
    const t = setTimeout(() => { if (!isIos && /android/i.test(ua)) setShow(true); }, 2500);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); clearTimeout(t); };
  }, []);

  if (!show) return null;
  const snooze = () => { localStorage.setItem('s2s-install-snooze', String(Date.now() + 14 * 86400e3)); setShow(false); };
  const install = async () => {
    if (prompt) { await prompt.prompt(); const r = await prompt.userChoice; if (r.outcome === 'accepted') setShow(false); setPrompt(null); }
    else setSteps(true);
  };
  const light = variant === 'light';

  return (
    <section aria-label="Get the app" className={`rise relative overflow-hidden rounded-3xl p-5 ${light ? 'bg-white/12 text-white ring-1 ring-white/25 backdrop-blur' : 'bg-gradient-to-br from-lilac via-blush to-gold-soft text-ink shadow-soft ring-1 ring-plum/10'}`}>
      <button type="button" onClick={snooze} aria-label="Not now" className={`absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full ${light ? 'hover:bg-white/15' : 'hover:bg-white/70'}`}><X size={20} /></button>
      <div className="flex items-start gap-4 pr-8">
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${light ? 'bg-white/20' : 'bg-white text-berry shadow-sm'}`}><Smartphone size={26} /></span>
        <div>
          <p className="text-xl font-bold">Get the app on your phone</p>
          <p className={`mt-1 text-base ${light ? 'text-white/85' : 'muted'}`}>Open She2Stardom with one tap from your home screen, like any other app. It uses very little data.</p>
        </div>
      </div>
      {!steps && (
        <button type="button" onClick={install} className={`btn btn-big mt-4 ${light ? 'bg-white text-plum hover:bg-blush' : 'bg-plum text-white hover:bg-plum-dark'}`}>
          <Download size={22} /> {ios ? 'Add to my iPhone' : 'Install the app'}
        </button>
      )}
      {steps && (
        <ol className={`mt-4 space-y-3 rounded-2xl p-4 text-lg ${light ? 'bg-white/10' : 'bg-white/80'}`}>
          {ios ? (
            <>
              <li className="flex items-center gap-3"><span className="font-bold">1.</span> Tap the <Share size={22} aria-label="Share" className="inline" /> <strong>Share</strong> button at the bottom of Safari.</li>
              <li className="flex items-center gap-3"><span className="font-bold">2.</span> Choose <PlusSquare size={22} aria-hidden="true" /> <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li>
            </>
          ) : (
            <>
              <li><span className="font-bold">1.</span> Open this page in <strong>Chrome</strong>.</li>
              <li><span className="font-bold">2.</span> Tap the <strong>⋮ menu</strong> at the top right, then <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
            </>
          )}
        </ol>
      )}
      {ios && !steps && <p className={`mt-2 text-center text-base ${light ? 'text-white/80' : 'muted'}`}>On iPhone, open this page in Safari.</p>}
    </section>
  );
}
