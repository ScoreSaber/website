'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type OmniSearchSession = { status: 'closed' } | { status: 'open'; initialQuery: string | null };

type OmniSearchContextValue = {
   open: boolean;
   setOpen: (open: boolean) => void;
   toggle: () => void;
   initialQuery: string | null;
   openWithQuery: (query: string) => void;
   clearInitialQuery: () => void;
};

const OmniSearchContext = createContext<OmniSearchContextValue | null>(null);

export function OmniSearchProvider({ children }: { children: React.ReactNode }) {
   const [session, setSession] = useState<OmniSearchSession>({ status: 'closed' });

   const setOpen = useCallback((nextOpen: boolean) => {
      setSession((current) => {
         if (!nextOpen) return { status: 'closed' };
         return current.status === 'open' ? current : { status: 'open', initialQuery: null };
      });
   }, []);

   const toggle = useCallback(() => {
      setSession((current) => (current.status === 'open' ? { status: 'closed' } : { status: 'open', initialQuery: null }));
   }, []);

   const openWithQuery = useCallback((query: string) => {
      setSession({ status: 'open', initialQuery: query });
   }, []);

   const clearInitialQuery = useCallback(() => {
      setSession((current) => (current.status === 'open' ? { status: 'open', initialQuery: null } : current));
   }, []);

   useEffect(() => {
      function handleKeyDown(e: KeyboardEvent) {
         if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === '/')) {
            e.preventDefault();
            toggle();
         }
      }
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
   }, [toggle]);

   const open = session.status === 'open';
   const initialQuery = session.status === 'open' ? session.initialQuery : null;

   const value = useMemo(
      () => ({ open, setOpen, toggle, initialQuery, openWithQuery, clearInitialQuery }),
      [open, setOpen, toggle, initialQuery, openWithQuery, clearInitialQuery]
   );

   return <OmniSearchContext.Provider value={value}>{children}</OmniSearchContext.Provider>;
}

export function useOmniSearch(): OmniSearchContextValue {
   const ctx = useContext(OmniSearchContext);
   if (!ctx) throw new Error('useOmniSearch must be used within OmniSearchProvider');
   return ctx;
}
