import { Children, type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';

import { z } from 'zod';

import { CHRISTMAS_THEME_ENABLED } from '@/shell/christmas';

const FLICKER_MIN_DELAY_MS = 50;
const FLICKER_MAX_DELAY_MS = 400;
const FLICKER_ON_DELAY_SCALE = 5;
const FLICKER_OFF_DELAY_SCALE = 0.32;
const SPARK_MIN_COUNT = 1;
const SPARK_MAX_COUNT = 3;
const SPARK_LIFETIME_MS = 340;
const LIGHTS = CHRISTMAS_THEME_ENABLED ? ['yellow', 'green', 'red'] : ['yellow'];

type NeonSpark = {
   id: number;
   x: number;
   y: number;
   size: number;
   angle: number;
   distance: number;
   delay: number;
   duration: number;
};

type NeonLampPhase = 'lit' | 'dim';

type NeonLampState = {
   phase: NeonLampPhase;
   lightIndex: number;
   sparks: NeonSpark[];
};

const singleTextSchema = z.string();

export function ScoreSaberBrand({ children }: { children: ReactNode }) {
   const { phase, light, sparks } = useNeonFlicker();
   const brandText = getSingleTextChild(children);

   return (
      <span className="relative isolate inline-block align-baseline whitespace-nowrap">
         <span className="home-brand-text text-primary font-pixel relative z-10 font-black tracking-widest [-webkit-text-stroke:1px_currentColor]">
            {brandText === null ? children : renderBrandText(brandText, phase, light, sparks)}
         </span>
      </span>
   );
}

function getSingleTextChild(children: ReactNode) {
   const childArray = Children.toArray(children);
   if (childArray.length !== 1) return null;

   const parsed = singleTextSchema.safeParse(childArray[0]);
   return parsed.success ? parsed.data : null;
}

function useNeonFlicker() {
   const [lamp, setLamp] = useState<NeonLampState>({ phase: 'lit', lightIndex: 0, sparks: [] });
   const nextSparkId = useRef(0);

   useEffect(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
         return;
      }

      let timeoutId: number | undefined;
      const sparkCleanupIds = new Set<number>();

      const scheduleToggle = (currentPhase: NeonLampPhase) => {
         const sourceDelayMs = getRandomBetween(FLICKER_MIN_DELAY_MS, FLICKER_MAX_DELAY_MS);
         const delayMs = currentPhase === 'lit' ? sourceDelayMs * FLICKER_ON_DELAY_SCALE : sourceDelayMs * FLICKER_OFF_DELAY_SCALE;

         timeoutId = window.setTimeout(() => {
            const nextPhase: NeonLampPhase = currentPhase === 'lit' ? 'dim' : 'lit';

            if (nextPhase === 'dim') {
               setLamp((state) => ({ ...state, phase: 'dim' }));
            } else {
               const nextSparks = createSparks(nextSparkId);
               const nextSparkIds = new Set(nextSparks.map((spark) => spark.id));

               setLamp((state) => ({
                  phase: 'lit',
                  lightIndex: (state.lightIndex + 1) % LIGHTS.length,
                  sparks: [...state.sparks.slice(-18), ...nextSparks]
               }));

               const cleanupId = window.setTimeout(() => {
                  sparkCleanupIds.delete(cleanupId);
                  setLamp((state) => ({
                     ...state,
                     sparks: state.sparks.filter((spark) => !nextSparkIds.has(spark.id))
                  }));
               }, SPARK_LIFETIME_MS);
               sparkCleanupIds.add(cleanupId);
            }

            scheduleToggle(nextPhase);
         }, delayMs);
      };

      scheduleToggle('lit');

      return () => {
         if (timeoutId !== undefined) window.clearTimeout(timeoutId);
         for (const cleanupId of sparkCleanupIds) window.clearTimeout(cleanupId);
      };
   }, []);

   return { phase: lamp.phase, light: LIGHTS[lamp.lightIndex], sparks: lamp.sparks };
}

function createSparks(nextSparkId: { current: number }): NeonSpark[] {
   const count = Math.floor(getRandomBetween(SPARK_MIN_COUNT, SPARK_MAX_COUNT + 1));
   return Array.from({ length: count }, () => ({
      id: nextSparkId.current++,
      x: getRandomBetween(34, 74),
      y: getRandomBetween(22, 78),
      size: getRandomBetween(1.7, 3.2),
      angle: getRandomBetween(-38, 38),
      distance: getRandomBetween(7, 16),
      delay: getRandomBetween(0, 18),
      duration: getRandomBetween(220, 360)
   }));
}

function renderBrandText(text: string, phase: NeonLampPhase, light: string, sparks: NeonSpark[]) {
   const lowerText = text.toLowerCase();
   const firstEIndex = lowerText.indexOf('e');
   const flickerIndex = firstEIndex === -1 ? -1 : lowerText.indexOf('e', firstEIndex + 1);

   if (flickerIndex === -1) {
      return text;
   }

   return (
      <>
         {text.slice(0, flickerIndex)}
         <span className="home-brand-flicker-anchor">
            <span className={`home-brand-flicker-letter${phase === 'lit' ? '' : ' is-off'}`}>{text.charAt(flickerIndex)}</span>
            <span className="home-brand-sparks" data-light={light} aria-hidden>
               {sparks.map((spark) => {
                  const style: CSSProperties & {
                     '--spark-x': string;
                     '--spark-y': string;
                     '--spark-size': string;
                     '--spark-angle': string;
                     '--spark-distance': string;
                     '--spark-delay': string;
                     '--spark-duration': string;
                  } = {
                     '--spark-x': `${spark.x}%`,
                     '--spark-y': `${spark.y}%`,
                     '--spark-size': `${spark.size}px`,
                     '--spark-angle': `${spark.angle}deg`,
                     '--spark-distance': `${spark.distance}px`,
                     '--spark-delay': `${spark.delay}ms`,
                     '--spark-duration': `${spark.duration}ms`
                  };
                  return <span key={spark.id} className="home-brand-spark" style={style} />;
               })}
            </span>
         </span>
         {text.slice(flickerIndex + 1)}
      </>
   );
}

function getRandomBetween(min: number, max: number) {
   return Math.random() * (max - min) + min;
}
