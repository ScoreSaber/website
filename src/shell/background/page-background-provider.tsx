'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

interface BackgroundConfig {
   src: string;
   candidates?: string[];
   invertImage?: boolean;
   reducedBlur?: boolean;
}

const PageBackgroundContext = createContext<{
   config: BackgroundConfig | null;
   set: (config: BackgroundConfig | null) => void;
}>({ config: null, set: () => {} });

export function PageBackgroundProvider({ children }: { children: React.ReactNode }) {
   const [config, setConfig] = useState<BackgroundConfig | null>(null);
   const value = useMemo(() => ({ config, set: setConfig }), [config]);
   return <PageBackgroundContext.Provider value={value}>{children}</PageBackgroundContext.Provider>;
}

export function usePageBackgroundConfig() {
   return useContext(PageBackgroundContext).config;
}

// cleanup and the next page's set land in one commit, so the crossfade survives navigation
export function SetPageBackground({ src, candidates, invertImage, reducedBlur }: BackgroundConfig) {
   const { set } = useContext(PageBackgroundContext);
   useEffect(() => {
      set({ src, candidates, invertImage, reducedBlur });
      return () => set(null);
   }, [candidates, invertImage, reducedBlur, set, src]);
   return null;
}
