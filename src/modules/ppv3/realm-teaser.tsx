import { useEffect, useState } from 'react';

import { Link } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { RealmPortal } from './realm-portal';
import { PPv3VideoPromo } from './video-promo';

const releaseAt = Date.parse('2026-12-19T19:00:00Z');

export function RealmTeaser() {
   const t = useTranslations();

   return (
      <main
         id="main-content"
         className="ppv3-poster bg-sliced-bg text-sliced-bg font-pixel @container-size relative isolate h-dvh min-h-88 overflow-hidden leading-none font-medium portrait:min-h-140"
      >
         <div aria-hidden className="clip-stairs bg-sliced-yellow absolute inset-0 -z-1" />
         <Link
            to="/"
            className="ppv3-back absolute inline-flex min-h-11 items-center uppercase underline-offset-4 outline-current hover:underline focus-visible:underline"
         >
            <svg viewBox="0 0 18 14" width="18" height="14" fill="currentColor" aria-hidden>
               <path d="M6 0h2v2H6v2H4v2h14v2H4v2h2v2h2v2H6v-2H4v-2H2V8H0V6h2V4h2V2h2z" />
            </svg>
            {t('ppv3.back')}
         </Link>
         <div className="ppv3-title absolute flex -translate-y-1/2 flex-col items-start portrait:top-1/4 portrait:left-8/100">
            <h1 className="ppv3-heading">{t('sidebar.ppv3')}</h1>
            <div className="clip-notched ppv3-status bg-sliced-bg text-sliced-yellow flex items-center uppercase">
               <svg viewBox="0 0 14 16" width="0.78em" fill="currentColor" aria-hidden>
                  <path fillRule="evenodd" d="M4 0h6v2h2v5h2v9H0V7h2V2h2zm0 2v5h6V2zm2 8v3h2v-3z" />
               </svg>
               {t('ppv3.status')}
            </div>
            <p className="sr-only">{t('ppv3.earlyAccess')}</p>
         </div>
         <RealmPortal />
         <Countdown />
         <PPv3VideoPromo teaser />
      </main>
   );
}

function Countdown() {
   const t = useTranslations('ppv3');
   const units = [t('days'), t('hours'), t('minutes'), t('seconds')];
   const [remaining, setRemaining] = useState<number>();
   const values =
      remaining === undefined
         ? ['--', '--', '--', '--']
         : [Math.floor(remaining / 86_400), Math.floor(remaining / 3600) % 24, Math.floor(remaining / 60) % 60, remaining % 60].map((value) =>
              String(value).padStart(2, '0')
           );

   useEffect(() => {
      let timer: number | undefined;

      function sync() {
         window.clearTimeout(timer);
         if (document.hidden) return;
         const msLeft = releaseAt - Date.now();
         setRemaining(Math.max(0, Math.ceil(msLeft / 1000)));
         if (msLeft > 0) timer = window.setTimeout(sync, msLeft % 1000 || 1000);
      }
      sync();
      document.addEventListener('visibilitychange', sync);
      return () => {
         window.clearTimeout(timer);
         document.removeEventListener('visibilitychange', sync);
      };
   }, []);

   return (
      <div
         className="ppv3-clock text-sliced-fg absolute top-77/100 left-1/2 flex -translate-1/2 items-center justify-center text-center uppercase portrait:top-84/100"
         role="timer"
      >
         {units.map((unit, i) => (
            <div key={unit} className="ppv3-unit first:text-sliced-yellow relative grid">
               <span>{values[i]}</span>
               <span className="text-ppv3-caption text-sliced-muted">{unit}</span>
            </div>
         ))}
      </div>
   );
}
