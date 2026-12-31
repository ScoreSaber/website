'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { env } from '@/env';
import { getLudusPlayerPresence } from '@/modules/live/ludus/packets';
import { useLudus, type LudusState } from '@/modules/live/ludus/use-ludus';
import { api } from '@/shared/api/ApiInstance';
import { cn } from '@/shared/format/helpers';
import { optionalApiData } from '@/shared/result/api';

type PlayerLivePresenceState = Pick<LudusState, 'status' | 'rooms' | 'scores'>;

const spectateRoute = getRouteApi('/spectate/$playerId');

const PlayerLivePresenceContext = createContext<(PlayerLivePresenceState & { enabled: boolean }) | null>(null);

export function PlayerLivePresenceProvider({ children, enabled = true }: { children: ReactNode; enabled?: boolean }) {
   const parent = useContext(PlayerLivePresenceContext);
   const ludus = useLudus({
      enabled: enabled && !parent?.enabled,
      ludusBaseUrl: env.NEXT_PUBLIC_LUDUS_URL,
      roomContext: 'PUBLIC_PRESENCE',
      clientType: 'WEBSITE'
   });
   const own = useMemo(() => ({ ...ludus, enabled }), [ludus, enabled]);
   const value = parent?.enabled ? parent : own;

   return <PlayerLivePresenceContext.Provider value={value}>{children}</PlayerLivePresenceContext.Provider>;
}

export function useLivePlayersState() {
   const ludus = useContext(PlayerLivePresenceContext);
   if (!ludus || !ludus.enabled) return 'unavailable';
   if (ludus.status === 'idle' || ludus.status === 'connecting') return 'loading';

   return ludus.rooms.some((room) => room.playerIds.length > 0) ? 'available' : 'unavailable';
}

export function PlayerLivePresenceIndicator({ playerId, className }: { playerId: string; className?: string }) {
   const ludus = useLudus({ enabled: true, ludusBaseUrl: env.NEXT_PUBLIC_LUDUS_URL, roomContext: 'PUBLIC_PRESENCE', clientType: 'WEBSITE' });

   return ludus.status === 'connected' && ludus.rooms.length > 0 ? <LivePresence playerId={playerId} className={className} ludus={ludus} /> : null;
}

export function PlayerListLivePresenceIndicator({ playerId, className, linked = true }: { playerId: string; className?: string; linked?: boolean }) {
   const ludus = useContext(PlayerLivePresenceContext);

   return ludus?.status === 'connected' && ludus.rooms.length > 0 ? (
      <LivePresence playerId={playerId} className={className} ludus={ludus} compact linked={linked} />
   ) : null;
}

export function useLivePlayerId(playerId: string) {
   const { data: aliases } = useQuery({
      queryKey: ['livePlayerIdAliases'],
      queryFn: () => optionalApiData(api.player.playerControllerGetLivePlayerIdAliases()),
      staleTime: 15_000,
      refetchInterval: 30_000
   });
   return aliases?.find((alias) => alias.playerId === playerId)?.livePlayerId ?? playerId;
}

export function useListLivePresence(playerId: string) {
   const ludus = useContext(PlayerLivePresenceContext);
   const livePlayerId = useLivePlayerId(playerId);
   return ludus ? getLudusPlayerPresence(ludus, livePlayerId) : null;
}

function LivePresence({
   playerId,
   className,
   ludus,
   compact = false,
   linked = true
}: {
   playerId: string;
   className?: string;
   ludus: PlayerLivePresenceState;
   compact?: boolean;
   linked?: boolean;
}) {
   const t = useTranslations();
   const livePlayerId = useLivePlayerId(playerId);
   const presence = useMemo(() => getLudusPlayerPresence(ludus, livePlayerId), [ludus, livePlayerId]);
   if (!presence.connected) return null;

   const dot = (
      <span
         className={cn(
            'ring-background shrink-0 rounded-full transition-shadow duration-150 group-hover/live:ring-0 group-focus-visible/live:ring-0',
            compact ? 'size-2 ring-1' : 'size-2.5 ring-2',
            presence.playing ? 'bg-chart-primary' : 'bg-status-success'
         )}
         aria-hidden="true"
      />
   );
   if (!linked) return <span className={cn('inline-flex p-0.5', className)}>{dot}</span>;

   return (
      <spectateRoute.Link
         params={{ playerId }}
         aria-label={t('player.livePresence.openViewer')}
         className={cn(
            'group/live text-foreground hover:bg-background/90 hover:text-accent-foreground focus-visible:bg-background/90 focus-visible:ring-ring/50 inline-flex w-fit shrink-0 items-center justify-start overflow-hidden rounded-full leading-none font-semibold whitespace-nowrap transition-all duration-200 ease-out outline-none hover:shadow-md focus-visible:shadow-md focus-visible:ring-3',
            compact
               ? 'text-4xs h-3.5 max-w-3.5 min-w-3.5 p-0.5 hover:max-w-32 focus-visible:max-w-32'
               : 'text-3xs h-5 max-w-5 min-w-5 p-1 hover:max-w-40 focus-visible:max-w-40',
            className
         )}
      >
         {dot}
         <span
            className={cn(
               'flex items-center overflow-hidden whitespace-nowrap opacity-0 transition-opacity duration-150 group-hover/live:opacity-100 group-focus-visible/live:opacity-100',
               compact ? 'ml-1' : 'ml-1.5'
            )}
         >
            <span className={cn('leading-none', !compact && '-translate-y-px')}>
               {presence.playing ? t('player.livePresence.live') : t('player.livePresence.online')}
            </span>
            <span className={cn('bg-primary/45 w-px shrink-0', compact ? 'mx-0.5 h-1.5' : 'mx-1 h-2')} aria-hidden="true" />
            <span className={cn('text-muted-foreground leading-none font-medium normal-case', !compact && '-translate-y-px')}>
               {t('player.livePresence.spectateCta')}
            </span>
         </span>
      </spectateRoute.Link>
   );
}
