'use client';

import { createContext, useContext, useMemo, useRef, type ReactNode, type RefObject } from 'react';

interface ReplayPlayer {
   scoreId: number | undefined;
   hasReplay: boolean;
   frameRef: RefObject<HTMLIFrameElement | null>;
   timeRef: RefObject<number | null>;
}

const ReplayPlayerContext = createContext<ReplayPlayer | null>(null);

export function ReplayPlayerProvider({ scoreId, hasReplay, children }: Pick<ReplayPlayer, 'scoreId' | 'hasReplay'> & { children: ReactNode }) {
   const frameRef = useRef<HTMLIFrameElement>(null);
   const timeRef = useRef<number>(null);
   const player = useMemo(() => ({ scoreId, hasReplay, frameRef, timeRef }), [scoreId, hasReplay]);

   return <ReplayPlayerContext value={player}>{children}</ReplayPlayerContext>;
}

export function useReplayPlayer() {
   return useContext(ReplayPlayerContext);
}
