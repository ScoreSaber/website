'use client';

import { useRef, useState, type MouseEvent } from 'react';

import { FastForward, Heart } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { cn } from '@/shared/format/helpers';

const DOUBLE_TAP_MS = 280;
const HOLD_MS = 350;
export const SKIP_SECONDS = 10;
const SKIP_EDGE = 0.3;

interface ReelGesturesProps {
   onTapAction: () => void;
   onHoverAction: () => void;
   onSkipAction: (seconds: number) => void;
   onLikeAction: () => void;
   onHoldAction: (holding: boolean) => void;
}

export function ReelGestures({ onTapAction, onHoverAction, onSkipAction, onLikeAction, onHoldAction }: ReelGesturesProps) {
   const t = useTranslations('feed');
   const holdTimerRef = useRef(0);
   const tapTimerRef = useRef(0);
   const lastTapRef = useRef(-Infinity);
   const heldRef = useRef(false);
   const [holding, setHolding] = useState(false);
   const [doubleTap, setDoubleTap] = useState<{ id: number; seconds: number } | null>(null);

   function press() {
      heldRef.current = false;
      holdTimerRef.current = window.setTimeout(() => {
         heldRef.current = true;
         setHolding(true);
         onHoldAction(true);
      }, HOLD_MS);
   }

   function release() {
      window.clearTimeout(holdTimerRef.current);
      if (!holding) return;
      setHolding(false);
      onHoldAction(false);
   }

   function tap(event: MouseEvent) {
      if (heldRef.current) return;
      window.clearTimeout(tapTimerRef.current);
      const repeated = event.timeStamp - lastTapRef.current < DOUBLE_TAP_MS;
      lastTapRef.current = event.timeStamp;
      if (!repeated) {
         tapTimerRef.current = window.setTimeout(onTapAction, DOUBLE_TAP_MS);
         return;
      }

      const { left, width } = event.currentTarget.getBoundingClientRect();
      const position = (event.clientX - left) / width;
      let seconds = 0;
      if (position < SKIP_EDGE) seconds = -SKIP_SECONDS;
      else if (position > 1 - SKIP_EDGE) seconds = SKIP_SECONDS;

      setDoubleTap({ id: event.timeStamp, seconds });
      if (seconds === 0) onLikeAction();
      else onSkipAction(seconds);
   }

   return (
      <>
         <button
            type="button"
            aria-label={t('playPause')}
            className="absolute inset-0 touch-pan-y select-none [-webkit-touch-callout:none]"
            onPointerMove={({ pointerType }) => pointerType === 'mouse' && onHoverAction()}
            onPointerDown={press}
            onPointerUp={release}
            onPointerCancel={release}
            onPointerLeave={release}
            onContextMenu={(event) => event.preventDefault()}
            onClick={tap}
         />
         {doubleTap && (
            <span
               key={doubleTap.id}
               className={cn(
                  'animate-out fade-out-0 fill-mode-forwards pointer-events-none absolute inset-y-0 flex items-center justify-center text-lg font-bold text-white drop-shadow-md duration-700',
                  doubleTap.seconds === 0 && 'inset-x-0',
                  doubleTap.seconds < 0 && 'left-0 w-1/3',
                  doubleTap.seconds > 0 && 'right-0 w-1/3'
               )}
            >
               {doubleTap.seconds === 0 ? (
                  <Heart className="text-destructive size-24 fill-current" />
               ) : (
                  t(doubleTap.seconds < 0 ? 'skipBack' : 'skipForward', { seconds: SKIP_SECONDS })
               )}
            </span>
         )}
         {holding && (
            <span className="pointer-events-none absolute inset-x-0 top-44 mx-auto flex w-fit items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-sm font-semibold text-white">
               {t('speed')}
               <FastForward className="size-4 fill-current" />
            </span>
         )}
      </>
   );
}
