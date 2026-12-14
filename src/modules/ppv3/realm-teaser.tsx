import { useEffect, useState } from 'react';

import { Link } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { RealmPortal } from './realm-portal';

const dayMs = 86_400_000;
const fragments = ['?0', '3F', '7_', '?3', 'E4', '?1', 'FF', '12'];
const tickOrder = [3, 2, 3, 0, 3, 1, 3, 0];
const fridayPacific = Date.parse('2026-12-18T00:00:00-08:00');
const sundayPacific = Date.parse('2026-12-20T00:00:00-08:00');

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
            <p className="sr-only">{t('ppv3.unknown')}</p>
         </div>
         <RealmPortal />
         <Countdown />
      </main>
   );
}

function Countdown() {
   const t = useTranslations('ppv3');
   const units = [t('days'), t('hours'), t('minutes'), t('seconds')];
   const [values, setValues] = useState(['??', '3F', '?3', '12']);

   useEffect(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      let tick = 0;
      let timer: number | undefined;
      function change(field: number) {
         const pool = field === 0 ? weekendHints() : fragments;
         const draw = Math.random();
         setValues((current) => {
            const choices = pool.filter((value) => !current.includes(value));
            if (!choices.length) return current;
            const next = choices[Math.floor(draw * choices.length)];
            return current.map((value, i) => (i === field ? next : value));
         });
      }

      function sync() {
         window.clearInterval(timer);
         if (document.hidden) return;
         change(0);
         if (!reduced.matches) timer = window.setInterval(() => change(tickOrder[tick++ % tickOrder.length]), 1000);
      }
      sync();
      document.addEventListener('visibilitychange', sync);
      reduced.addEventListener('change', sync);
      return () => {
         window.clearInterval(timer);
         document.removeEventListener('visibilitychange', sync);
         reduced.removeEventListener('change', sync);
      };
   }, []);

   return (
      <div
         className="ppv3-clock text-sliced-fg absolute top-77/100 left-1/2 flex -translate-1/2 items-center justify-center text-center uppercase portrait:top-84/100"
         aria-hidden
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

function weekendHints() {
   const now = Date.now();
   const first = Math.max(0, Math.ceil((fridayPacific - now) / dayMs));
   const last = Math.ceil((sundayPacific - now) / dayMs);
   if (last < 0) return ['??'];
   return Array.from({ length: last - first + 1 }, (_, i) => `${first + i}?`);
}
