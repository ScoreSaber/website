'use client';

import { useState } from 'react';

import { useSnowEnabled } from '@/shell/snow/snow-preference';

const FLAKE_COUNT = 36;
const FLAKE_SIZES = [3, 3, 4, 4, 5, 6];

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);

function createFlakes() {
   return Array.from({ length: FLAKE_COUNT }, () => {
      const size = FLAKE_SIZES[Math.floor(Math.random() * FLAKE_SIZES.length)];
      return {
         left: `${randomBetween(0, 100)}vw`,
         width: size,
         height: size,
         opacity: randomBetween(0.55, 0.95),
         animationDuration: `${randomBetween(9, 22)}s`,
         animationDelay: `-${randomBetween(0, 22)}s`,
         '--snow-x-start': `${randomBetween(-10, 10)}vw`,
         '--snow-x-end': `${randomBetween(-10, 10)}vw`
      };
   });
}

export function PixelSnow() {
   const enabled = useSnowEnabled();
   const [flakes] = useState(createFlakes);

   if (!enabled) return null;

   return (
      <div aria-hidden className="pointer-events-none fixed inset-0 z-45 overflow-hidden">
         {flakes.map((style, index) => (
            <span key={index} className="pixel-snowflake bg-slate-400 dark:bg-slate-100" style={style} />
         ))}
      </div>
   );
}
