'use client';

import { useEffect, useState } from 'react';

import { useHydrated } from '@tanstack/react-router';

import type { ViewerMessage } from '@/shared/viewer-messages';

const SIDEWAYS_PHONE_QUERY = '(orientation: landscape) and (min-aspect-ratio: 3/2) and (max-height: 32rem) and (pointer: coarse)';

type ImmersiveMode = 'portrait' | 'landscape';

export type Immersive = ReturnType<typeof useImmersive>;

export function useImmersive(enabled: boolean) {
   const supported = useHydrated() && 'popover' in HTMLElement.prototype;
   const [chosen, setChosen] = useState<ImmersiveMode | null>(null);
   const [sideways, setSideways] = useState(false);
   const [dismissed, setDismissed] = useState(false);
   const [controlsVisible, setControlsVisible] = useState(true);
   const automatic = sideways && !dismissed ? 'landscape' : null;

   useEffect(() => {
      const media = window.matchMedia(SIDEWAYS_PHONE_QUERY);

      function update() {
         setSideways(media.matches);
         if (media.matches) return;
         setDismissed(false);
         setChosen((mode) => (mode === 'landscape' ? null : mode));
      }

      update();
      media.addEventListener('change', update);
      return () => media.removeEventListener('change', update);
   }, []);

   return {
      mode: enabled && supported ? (chosen ?? automatic) : null,
      offered: enabled && supported && !document.fullscreenEnabled,
      controlsVisible,
      enter: setChosen,
      exit: () => {
         setChosen(null);
         setDismissed(sideways);
      },
      handleMessage: (message: ViewerMessage) => {
         if (message.type === 'chroviewer:controls') setControlsVisible(message.visible);
      }
   };
}
