'use client';

import { useState, type CSSProperties } from 'react';

import { useSnowEnabled } from '@/shell/snow/snow-preference';

const FLAKE_COUNT = 36;
const FLAKE_SIZES = [3, 3, 4, 4, 5, 6];

type FlakeStyle = CSSProperties & {
   '--flake-left': string;
   '--flake-size': string;
   '--flake-opacity': number;
   '--flake-animation': string;
   '--snow-x-start': string;
   '--snow-x-end': string;
};

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);

function createFlakes() {
   return Array.from({ length: FLAKE_COUNT }, () => ({
      left: randomBetween(0, 100),
      size: FLAKE_SIZES[Math.floor(Math.random() * FLAKE_SIZES.length)],
      opacity: randomBetween(0.55, 0.95),
      duration: randomBetween(9, 22),
      delay: randomBetween(0, 22),
      driftStart: randomBetween(-10, 10),
      driftEnd: randomBetween(-10, 10)
   }));
}

export function PixelSnow() {
   const enabled = useSnowEnabled();
   const [flakes] = useState(createFlakes);

   if (!enabled) return null;

   return (
      <div aria-hidden className="pointer-events-none fixed inset-0 z-45 overflow-hidden">
         {flakes.map((flake, index) => {
            const style: FlakeStyle = {
               '--flake-left': `${flake.left}vw`,
               '--flake-size': `${flake.size}px`,
               '--flake-opacity': flake.opacity,
               '--flake-animation': `pixel-snowfall ${flake.duration}s linear -${flake.delay}s infinite`,
               '--snow-x-start': `${flake.driftStart}vw`,
               '--snow-x-end': `${flake.driftEnd}vw`
            };
            return (
               <span
                  key={index}
                  style={style}
                  className="bg-muted-foreground/70 dark:bg-foreground absolute bottom-full left-(--flake-left) size-(--flake-size) animate-(--flake-animation) opacity-(--flake-opacity) will-change-transform motion-reduce:hidden"
               />
            );
         })}
      </div>
   );
}
