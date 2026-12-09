'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { computeDenyahSections } from '@/modules/player/denyah/denyah';
import { isDenyahFlipClearFor } from '@/modules/player/denyah/denyah-flip-schedule';
import { useDenyahMode } from '@/modules/player/denyah/denyah-mode-context';
import type { CssVariables } from '@/modules/player/shared/css-variables';
import type { PlayerControllerGetPlayerHistoryItem } from '@/shared/api/generated/ApiParams';
import { cn } from '@/shared/format/helpers';

const VARIANTS = [
   { src: '/images/denyah-skeleton-near.webp', durationMs: 1250, heightClass: 'h-[78%]', weight: 6 },
   { src: '/images/denyah-skeleton-far.webp', durationMs: 2250, heightClass: 'h-[78%]', weight: 3 },
   { src: '/images/denyah-skeleton-charge.webp', durationMs: 2600, heightClass: 'h-[92%]', weight: 1 }
];

const EYES = {
   good: { x: 0.505, y: 0.53 },
   bad: { x: 0.47, y: 0.48 }
};

const MIN_DELAY_MS = 10_000;
const EXTRA_DELAY_MS = 50_000;
const BLOCKED_RETRY_MS = 1500;

type Pass = { variant: (typeof VARIANTS)[number]; id: number };

export function DenyahSkeletonOverlay({ rankHistory, rankVisible }: { rankHistory: PlayerControllerGetPlayerHistoryItem[]; rankVisible: boolean }) {
   const active = useDenyahMode();
   const [pass, setPass] = useState<Pass | null>(null);
   const rootRef = useRef<HTMLDivElement>(null);
   const inViewRef = useRef(false);

   useEffect(() => {
      const root = rootRef.current;
      if (!active || !root) return;

      const observer = new IntersectionObserver(
         ([entry]) => {
            inViewRef.current = entry.isIntersecting;
         },
         { threshold: 0.5 }
      );
      observer.observe(root);
      return () => observer.disconnect();
   }, [active]);

   useEffect(() => {
      if (!active || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      for (const variant of VARIANTS) new Image().src = variant.src;

      const timers: number[] = [];
      const wait = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
      let id = 0;
      const schedule = () => wait(MIN_DELAY_MS + Math.random() * EXTRA_DELAY_MS, runSequence);
      const runSequence = () => {
         const variant = pickVariant();
         if (!inViewRef.current || !isDenyahFlipClearFor(variant.durationMs)) {
            wait(BLOCKED_RETRY_MS, runSequence);
            return;
         }
         setPass({ variant, id: ++id });
         wait(variant.durationMs, () => {
            setPass(null);
            schedule();
         });
      };
      schedule();

      return () => timers.forEach((timer) => window.clearTimeout(timer));
   }, [active]);

   const sections = useMemo(() => (active ? computeDenyahSections(rankHistory.map((entry) => entry.rank)) : []), [active, rankHistory]);

   if (!active) return null;

   const tileWidth = 100 / sections.length + 1;
   const faceVariables: CssVariables = {
      '--denyah-faces': sections.map((section) => `url(/images/denyah-${section.isGood ? 'good' : 'bad'}.png)`).join(', '),
      '--denyah-face-x': sections.map((section) => `${section.posPercent}%`).join(', '),
      '--denyah-face-size': `${tileWidth}% 100%`
   };

   return (
      <>
         {rankVisible && sections.length > 0 && (
            <div
               className={cn(
                  'bg-(image:--denyah-faces) bg-position-(--denyah-face-x) bg-size-(--denyah-face-size) pointer-events-none absolute inset-0 z-0 rounded-md bg-no-repeat opacity-10 transition duration-400',
                  pass && 'grayscale'
               )}
               style={faceVariables}
            />
         )}
         <div ref={rootRef} className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
            {pass &&
               rankVisible &&
               sections.map((section, i) => {
                  const eye = section.isGood ? EYES.good : EYES.bad;
                  const eyeVariables: CssVariables = {
                     '--eye-x': `${(section.posPercent / 100) * (100 - tileWidth) + eye.x * tileWidth}%`,
                     '--eye-y': `${eye.y * 100}%`
                  };
                  return (
                     <span key={i} className="absolute top-(--eye-y) left-(--eye-x) -translate-1/2 text-3xl" style={eyeVariables}>
                        👀
                     </span>
                  );
               })}
            {pass && (
               <img
                  key={pass.id}
                  src={`${pass.variant.src}#${pass.id}`}
                  alt=""
                  aria-hidden
                  className={cn('absolute bottom-0 left-0 w-full object-fill', pass.variant.heightClass)}
                  draggable={false}
               />
            )}
         </div>
      </>
   );
}

function pickVariant() {
   const total = VARIANTS.reduce((sum, variant) => sum + variant.weight, 0);
   let roll = Math.random() * total;
   for (const variant of VARIANTS) {
      roll -= variant.weight;
      if (roll <= 0) return variant;
   }
   return VARIANTS[0];
}
