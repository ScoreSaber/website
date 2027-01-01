'use client';

import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { useLiveMap } from '@/modules/live/spectate/use-live-map';
import { buildPlayerSummary } from '@/modules/player/player-summary';
import { useListLivePresence } from '@/modules/player/profile/player-live-presence-indicator';
import { LiveAvatar } from '@/modules/player/shared/live-avatar';
import { api } from '@/shared/api/ApiInstance';
import type { PlayerControllerGetPlayersDataItem } from '@/shared/api/generated/ApiParams';
import { CountryImage } from '@/shared/components/country-image';
import { cn } from '@/shared/format/helpers';
import { optionalApiData } from '@/shared/result/api';

const spectateRoute = getRouteApi('/spectate/$playerId');
const LIVE_PLAYERS_REFRESH_MS = 30_000;

type LivePlayer = PlayerControllerGetPlayersDataItem;

export function useLivePlayers(excludeId?: string) {
   const { data, isPending } = useQuery({
      queryKey: ['livePlayers'],
      queryFn: () => optionalApiData(api.player.playerControllerGetPlayers({ live: 'true', includeInactive: 'true', limit: 20 })),
      refetchInterval: LIVE_PLAYERS_REFRESH_MS
   });
   return { players: data?.data.filter((player) => player.id !== excludeId) ?? [], isPending };
}

export function LivePlayers({ excludeId }: { excludeId: string }) {
   const t = useTranslations('live.spectate');
   const { players } = useLivePlayers(excludeId);
   if (players.length === 0) return null;

   return (
      <section className="flex min-w-0 flex-col gap-2">
         <h2 className="text-sm font-semibold">{t('alsoLive')}</h2>
         <ul className="flex flex-col gap-1">
            {players.map((player) => (
               <li key={player.id}>
                  <LiveRow player={player} />
               </li>
            ))}
         </ul>
      </section>
   );
}

function LiveRow({ player }: { player: LivePlayer }) {
   const t = useTranslations('player.livePresence');
   const presence = useListLivePresence(player.id);
   const playing = presence?.playing ?? false;
   const { data: map } = useLiveMap(playing ? presence?.room?.loadedSongHash : undefined);

   return (
      <spectateRoute.Link params={{ playerId: player.id }} className="hover:bg-accent/50 flex items-center gap-2.5 rounded-lg p-2 transition-colors">
         <LiveAvatar player={player} size={32} linked={false} />
         <LivePlayerText player={player} status={playing ? (map?.songName ?? t('live')) : t('online')} />
      </spectateRoute.Link>
   );
}

function LivePlayerText({ player, status }: { player: LivePlayer; status?: string }) {
   return (
      <span className="flex min-w-0 flex-col">
         <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium">
            <CountryImage country={player.country} className="shrink-0" />
            <span className={cn('truncate', buildPlayerSummary(player).roleClassName)}>{player.name}</span>
         </span>
         {status && <span className="text-muted-foreground truncate text-xs">{status}</span>}
      </span>
   );
}
