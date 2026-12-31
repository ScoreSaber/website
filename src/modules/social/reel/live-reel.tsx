'use client';

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

import { MessageCircle } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { useAuth } from '@/modules/auth';
import { useLivePlayers } from '@/modules/live/spectate/live-players';
import { useLiveMap } from '@/modules/live/spectate/use-live-map';
import { useListLivePresence, useLivePlayerId } from '@/modules/player/profile/player-live-presence-indicator';
import { LiveAvatar } from '@/modules/player/shared/live-avatar';
import { PlayerName } from '@/modules/social/player-name';
import {
   REEL_RENDER_AHEAD,
   REEL_SETTLE_MS,
   ReelCaption,
   ReelFollowButton,
   ReelNotice,
   ReelPoster,
   ReelScroller,
   ReelStage
} from '@/modules/social/reel/reel-layout';
import { ReelMap } from '@/modules/social/reel/reel-map';
import { ReelShareButton } from '@/modules/social/reel/reel-share-button';
import { useReelViewer } from '@/modules/social/reel/use-reel-viewer';
import { ViewerFrame } from '@/modules/watch/viewer-frame';
import type { PlayerControllerGetPlayersDataItem } from '@/shared/api/generated/ApiParams';
import { getArcviewerUrl } from '@/shared/arcviewer-url';
import { CountryImage } from '@/shared/components/country-image';
import { useDesktopLayout } from '@/shared/ui-adjacent/viewport';
import { sendViewerCommand, type ViewerMessage } from '@/shared/viewer-messages';

type LiveDifficulty = Extract<ViewerMessage, { type: 'chroviewer:watching' }>['difficulty'];

export function LiveReel({ header }: { header: ReactNode }) {
   const t = useTranslations('feed');
   const { user } = useAuth();
   const { players, isPending } = useLivePlayers(user?.id);
   const frameRef = useRef<HTMLIFrameElement>(null);
   const scrollRef = useRef<HTMLDivElement>(null);
   const desktop = useDesktopLayout('lg');
   const [activeIndex, setActiveIndex] = useState(0);
   const [streamId, setStreamId] = useState<string | null>(null);
   const [watching, setWatching] = useState<{ playerId: string; difficulty: LiveDifficulty } | null>(null);
   const activeId = players.at(activeIndex)?.id;
   const viewer = useReelViewer({ frameRef, scrollRef, revealed: activeId !== undefined && activeId === watching?.playerId });
   const { stage, controlsVisible } = viewer;

   useEffect(() => {
      if (!activeId) return;
      const timer = setTimeout(() => setStreamId(activeId), REEL_SETTLE_MS);
      return () => clearTimeout(timer);
   }, [activeId]);

   if (players.length === 0) {
      return (
         <ReelStage>
            <ReelNotice loading={isPending}>{t('empty.live')}</ReelNotice>
            {header}
         </ReelStage>
      );
   }

   return (
      <ReelStage>
         {streamId && (
            <LiveStream
               playerId={streamId}
               frameRef={frameRef}
               ready={viewer.playback !== null}
               onMessageAction={viewer.handleMessage}
               onWatchingAction={(difficulty) => setWatching({ playerId: streamId, difficulty })}
            />
         )}
         <ReelScroller name="live-reel" scrollRef={scrollRef} viewer={viewer} header={header} onActiveIndexAction={setActiveIndex}>
            {players.map((player, index) => (
               <LivePage
                  key={player.id}
                  player={player}
                  nearby={Math.abs(index - activeIndex) <= REEL_RENDER_AHEAD}
                  active={player.id === activeId}
                  difficulty={player.id === activeId && player.id === watching?.playerId ? watching.difficulty : undefined}
                  controlsVisible={controlsVisible}
                  onShowControlsAction={viewer.showControls}
                  onOpenChatAction={!desktop && stage && !stage.chatOpen ? () => viewer.send({ type: 'chroviewer:chat', open: true }) : undefined}
               />
            ))}
         </ReelScroller>
      </ReelStage>
   );
}

interface LiveStreamProps {
   playerId: string;
   frameRef: RefObject<HTMLIFrameElement | null>;
   ready: boolean;
   onMessageAction: (message: ViewerMessage) => void;
   onWatchingAction: (difficulty: LiveDifficulty) => void;
}

function LiveStream({ playerId, frameRef, ready, onMessageAction, onWatchingAction }: LiveStreamProps) {
   const t = useTranslations('live.spectate');
   const livePlayerId = useLivePlayerId(playerId);
   const viewerSrc = getArcviewerUrl({ playerId: livePlayerId, feed: 'true' });
   const [frameSrc, setFrameSrc] = useState(viewerSrc);

   useEffect(() => {
      if (ready && frameRef.current) sendViewerCommand(frameRef.current, { type: 'chroviewer:spectate', playerId: livePlayerId });
      else setFrameSrc(viewerSrc);
   }, [livePlayerId]);

   return (
      <ViewerFrame
         src={frameSrc}
         title={t('stream')}
         frameRef={frameRef}
         onMessageAction={(message) => {
            onMessageAction(message);
            if (message.type === 'chroviewer:watching' && message.playerId === livePlayerId) onWatchingAction(message.difficulty);
         }}
      />
   );
}

interface LivePageProps {
   player: PlayerControllerGetPlayersDataItem;
   nearby: boolean;
   active: boolean;
   difficulty: LiveDifficulty | undefined;
   controlsVisible: boolean;
   onShowControlsAction: () => void;
   onOpenChatAction?: () => void;
}

function LivePage({ player, nearby, active, difficulty, controlsVisible, onShowControlsAction, onOpenChatAction }: LivePageProps) {
   const t = useTranslations();
   const presence = useListLivePresence(player.id);
   const playing = presence?.playing ?? false;
   const { data: map } = useLiveMap(playing ? presence?.room?.loadedSongHash : undefined);
   const revealed = difficulty !== undefined;

   return (
      <article className="relative h-full snap-start snap-always overflow-hidden">
         <ReelPoster src={nearby ? (map?.coverUrl ?? player.avatar) : undefined} revealed={revealed} loading={active && playing && !revealed} />
         <button
            type="button"
            aria-label={t('feed.showControls')}
            className="absolute inset-0"
            onClick={onShowControlsAction}
            onPointerMove={({ pointerType }) => pointerType === 'mouse' && onShowControlsAction()}
         />
         <ReelCaption
            raised={controlsVisible}
            rail={
               onOpenChatAction && (
                  <>
                     <Button type="button" variant="reel" size="reel" aria-label={t('feed.openChat')} onClick={onOpenChatAction}>
                        <MessageCircle />
                     </Button>
                     <ReelShareButton path={`/spectate/${player.id}`} />
                  </>
               )
            }
         >
            <div className="flex items-center gap-2.5">
               <LiveAvatar player={player} size={40} linked={false} />
               <div className="flex min-w-0 flex-col">
                  <span className="flex min-w-0 items-center gap-1.5 text-sm">
                     <CountryImage country={player.country} className="shrink-0" />
                     <PlayerName player={player} className="truncate" />
                  </span>
                  {presence?.room && (
                     <span className="text-xs text-white/70">{t('live.spectate.watching', { count: presence.room.viewerCount })}</span>
                  )}
               </div>
               <ReelFollowButton playerId={player.id} />
            </div>
            {map ? (
               <ReelMap map={map} difficulty={difficulty} />
            ) : (
               <p className="text-sm font-semibold">{(playing && presence?.room?.loadedSongName) || t('player.livePresence.online')}</p>
            )}
         </ReelCaption>
      </article>
   );
}
