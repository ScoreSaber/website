import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from 'react';

const DESKTOP_MEDIA_QUERIES = {
   md: '(width >= 48rem)',
   lg: '(width >= 64rem)'
};

const MobileRequestContext = createContext(false);

export function MobileRequestProvider({ mobile, children }: { mobile: boolean; children: ReactNode }) {
   return <MobileRequestContext value={mobile}>{children}</MobileRequestContext>;
}

export function useDesktopLayout(breakpoint: keyof typeof DESKTOP_MEDIA_QUERIES) {
   const mobileRequest = useContext(MobileRequestContext);
   const query = DESKTOP_MEDIA_QUERIES[breakpoint];
   const subscribe = useCallback(
      (onChange: () => void) => {
         const media = window.matchMedia(query);
         media.addEventListener('change', onChange);
         return () => media.removeEventListener('change', onChange);
      },
      [query]
   );

   return useSyncExternalStore(
      subscribe,
      () => window.matchMedia(query).matches,
      () => !mobileRequest
   );
}
