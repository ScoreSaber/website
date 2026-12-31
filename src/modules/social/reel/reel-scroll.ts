'use client';

import { useEffect, useEffectEvent, useRef, type RefObject } from 'react';

const WHEEL_QUIET_MS = 180;
const WHEEL_REPEAT_MS = 450;
const STALL_MS = 50;
const PUSH_EVENTS = 3;

export function stepReel({ current: scroller }: RefObject<HTMLDivElement | null>, direction: 1 | -1) {
   if (!scroller) return;
   const index = Math.round(scroller.scrollTop / scroller.clientHeight);
   scroller.scrollTo({ top: (index + direction) * scroller.clientHeight, behavior: 'smooth' });
}

export function useWheelStep(scrollRef: RefObject<HTMLDivElement | null>) {
   const quietTimerRef = useRef<number | null>(null);
   const lastRef = useRef({ at: 0, smallest: 0, stronger: 0, steppedAt: 0 });

   function waitForQuiet() {
      if (quietTimerRef.current !== null) window.clearTimeout(quietTimerRef.current);
      const due = performance.now() + WHEEL_QUIET_MS;
      quietTimerRef.current = window.setTimeout(() => {
         if (performance.now() - due > STALL_MS) waitForQuiet();
         else quietTimerRef.current = null;
      }, WHEEL_QUIET_MS);
   }

   return (deltaY: number) => {
      if (deltaY === 0) return;
      const now = performance.now();
      const size = Math.abs(deltaY);
      const last = lastRef.current;
      const fading = now - last.steppedAt > WHEEL_REPEAT_MS;
      const stronger = fading && now - last.at < STALL_MS && size > 30 && size > last.smallest * 2 ? last.stronger + 1 : 0;
      const newGesture = quietTimerRef.current === null || stronger >= PUSH_EVENTS;

      waitForQuiet();
      lastRef.current = newGesture
         ? { at: now, smallest: size, stronger: 0, steppedAt: now }
         : { at: now, smallest: fading ? Math.min(last.smallest, size) : size, stronger, steppedAt: last.steppedAt };
      if (newGesture) stepReel(scrollRef, deltaY > 0 ? 1 : -1);
   };
}

export function useReelKeys(onKeyAction: (event: KeyboardEvent) => void) {
   const handleKey = useEffectEvent((event: KeyboardEvent) => {
      const typing = event.target instanceof Element && event.target.closest('input, textarea, [role=dialog]') !== null;
      if (!typing) onKeyAction(event);
   });

   useEffect(() => {
      window.addEventListener('keydown', handleKey);
      return () => window.removeEventListener('keydown', handleKey);
   }, []);
}
