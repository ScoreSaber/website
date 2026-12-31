'use client';

import type { ReactNode } from 'react';

import { getRouteApi } from '@tanstack/react-router';
import { Loader2, RadioTower } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { LivePlayers } from '@/modules/live/spectate/live-players';
import { useLiveMap } from '@/modules/live/spectate/use-live-map';
import { useListLivePresence, useLivePlayerId, useLivePlayersState } from '@/modules/player/profile/player-live-presence-indicator';
import { useImmersive } from '@/modules/watch/use-immersive';
import { ViewerBackdrop, ViewerFrame } from '@/modules/watch/viewer-frame';
import { MapCredits, WatchActions, WatchHeader } from '@/modules/watch/watch-header';
import { WatchLayout } from '@/modules/watch/watch-layout';
import type { PlayerControllerGetPlayerBasicResponse } from '@/shared/api/generated/ApiParams';
import { getArcviewerUrl } from '@/shared/arcviewer-url';

const mapRoute = getRouteApi('/map/$id');

export function Spectate({ player }: { player: PlayerControllerGetPlayerBasicResponse }) {
   const t = useTranslations();
   const livePlayerId = useLivePlayerId(player.id);
   const presence = useListLivePresence(player.id);
   const connecting = useLivePlayersState() === 'loading';
   const connected = presence?.connected ?? false;
   const playing = presence?.playing ?? false;
   const immersive = useImmersive(connected);
   const room = presence?.room;
   const { data: map } = useLiveMap(playing ? room?.loadedSongHash : undefined);
   const viewerUrl = getArcviewerUrl({ playerId: livePlayerId });

   let title: ReactNode = player.name;
   if (playing && map) {
      title = (
         <mapRoute.Link params={{ id: map.id }} search={{ page: 1 }} className="hover:text-primary min-w-0 transition-colors">
            {[map.songName, map.songSubName].filter(Boolean).join(' ')}
         </mapRoute.Link>
      );
   } else if (playing) title = room?.loadedSongName;
   else if (connected) title = t('player.livePresence.online');

   return (
      <WatchLayout
         theatre
         immersive={immersive}
         player={
            connected ? (
               <ViewerFrame
                  src={getArcviewerUrl({ playerId: livePlayerId, header: 'false' })}
                  title={t('live.spectate.stream')}
                  onMessageAction={immersive.handleMessage}
               />
            ) : (
               <ViewerBackdrop src={player.avatar}>
                  {connecting ? (
                     <Loader2 className="size-6 animate-spin opacity-60" />
                  ) : (
                     <>
                        <RadioTower className="size-8 opacity-60" />
                        {t('live.spectate.offline', { player: player.name })}
                     </>
                  )}
               </ViewerBackdrop>
            )
         }
         rail={<LivePlayers excludeId={player.id} />}
      >
         <WatchHeader
            cover={map?.coverUrl ?? player.avatar}
            title={title}
            subtitle={playing && map ? <MapCredits map={map} /> : undefined}
            count={connected && room ? t('live.spectate.watching', { count: room.viewerCount }) : undefined}
            player={player}
            stats={player.stats}
            actions={
               <WatchActions
                  immersive={immersive}
                  path={`/spectate/${player.id}`}
                  viewer={connected ? { url: viewerUrl, label: t('live.spectate.openNewTab') } : null}
               />
            }
         />
      </WatchLayout>
   );
}
