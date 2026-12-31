import type { MouseEvent } from 'react';

import { linkOptions, useRouter } from '@tanstack/react-router';

import { getRouteHref, navigateToRoute } from '@/shared/url-state/route-location';

const INTERACTIVE_SELECTOR = 'a, button, input, [role="button"], [role="slider"]';

export function useScoreCardNavigation(scoreId: number) {
   const router = useRouter();

   return (event: MouseEvent<HTMLElement>) => {
      const { target, currentTarget } = event;
      if (!(target instanceof Element) || !currentTarget.contains(target) || target.closest(INTERACTIVE_SELECTOR)) return;
      if (window.getSelection()?.toString()) return;

      const location = linkOptions({ to: '/score/$scoreId', params: { scoreId } });
      if (event.metaKey || event.ctrlKey) {
         window.open(getRouteHref(router, location), '_blank');
         return;
      }
      void navigateToRoute(router, location);
   };
}
