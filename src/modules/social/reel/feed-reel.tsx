'use client';

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useTranslations } from 'use-intl';

import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';

import { useAutoplayNext } from '@/modules/scores/watch/autoplay-preference';
import { FeedComments } from '@/modules/social/feed-post';
import { feedQuery } from '@/modules/social/queries';
import { SKIP_SECONDS } from '@/modules/social/reel/reel-gestures';
import { REEL_RENDER_AHEAD, REEL_SETTLE_MS, ReelNotice, ReelScroller, ReelStage } from '@/modules/social/reel/reel-layout';
import { ReelPage } from '@/modules/social/reel/reel-page';
import { stepReel, useReelKeys } from '@/modules/social/reel/reel-scroll';
import { useReelViewer } from '@/modules/social/reel/use-reel-viewer';
import { useMarkPostSeen } from '@/modules/social/seen-posts';
import { useFreshFeed } from '@/modules/social/use-fresh-feed';
import { ReplayFrame } from '@/modules/watch/replay-frame';
import { ReplayPlayerProvider, useReplayPlayer } from '@/modules/watch/replay-player';
import type { FeedControllerGetFeedDataItem, FeedControllerGetFeedScope } from '@/shared/api/generated/ApiParams';
import { useDesktopLayout } from '@/shared/ui-adjacent/viewport';
import type { ViewerMessage } from '@/shared/viewer-messages';

const LOAD_AHEAD = 5;
const PRELOAD_COUNT = 2;
const REEL_QUERY_OPTIONS = { staleTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false };

export function FeedReel({ scope, header }: { scope: FeedControllerGetFeedScope; header: ReactNode }) {
   const t = useTranslations('feed');
   const [activeIndex, setActiveIndex] = useState(0);
   const { items, isPending, isError, isFetching, loadMore } = useReelItems(scope, activeIndex);
   const active = items.at(activeIndex);
   const needsMore = !isFetching && items.length - activeIndex <= LOAD_AHEAD;
   const loadNextPage = useEffectEvent(loadMore);

   useEffect(() => {
      if (needsMore) loadNextPage();
   }, [needsMore, items.length]);

   return (
      <ReelStage>
         {active ? (
            <ReplayPlayerProvider scoreId={active.score?.id} hasReplay={active.score?.hasReplay ?? false}>
               <ReelPlayer header={header} items={items} active={active} activeIndex={activeIndex} onActiveIndexAction={setActiveIndex} />
            </ReplayPlayerProvider>
         ) : (
            <>
               <ReelNotice loading={isPending}>{isError ? t('failedToLoad') : t(`empty.${scope}`)}</ReelNotice>
               {header}
            </>
         )}
      </ReelStage>
   );
}

function useReelItems(scope: FeedControllerGetFeedScope, activeIndex: number) {
   const primary = useInfiniteQuery({ ...feedQuery(scope, 'reel'), ...REEL_QUERY_OPTIONS });
   const followingEnded = scope === 'following' && primary.data !== undefined && !primary.hasNextPage;
   const everyone = useInfiniteQuery({ ...feedQuery('everyone', 'reel'), ...REEL_QUERY_OPTIONS, enabled: followingEnded });
   const pages = [...(primary.data?.pages ?? []), ...((followingEnded && everyone.data?.pages) || [])];
   const last = followingEnded ? everyone : primary;
   const complete = (scope !== 'following' || followingEnded) && last.isFetched && !last.hasNextPage;
   const { items } = useFreshFeed({
      scope,
      view: 'reel',
      pages: pages.map((page) => page.data),
      complete,
      insertAfter: activeIndex + 1
   });

   function loadMore() {
      if (primary.hasNextPage) void primary.fetchNextPage();
      else if (followingEnded && everyone.hasNextPage) void everyone.fetchNextPage();
   }

   return {
      items,
      isPending: !complete && !primary.isError,
      isError: primary.isError,
      isFetching: primary.isFetching || everyone.isFetching,
      loadMore
   };
}

interface ReelPlayerProps {
   header: ReactNode;
   items: FeedControllerGetFeedDataItem[];
   active: FeedControllerGetFeedDataItem;
   activeIndex: number;
   onActiveIndexAction: (index: number) => void;
}

function ReelPlayer({ header, items, active, activeIndex, onActiveIndexAction }: ReelPlayerProps) {
   const player = useReplayPlayer();
   const scrollRef = useRef<HTMLDivElement>(null);
   const markPostSeen = useMarkPostSeen();
   const autoplayNext = useAutoplayNext();
   const [commentsOpen, setCommentsOpen] = useState(false);
   const [loadedScoreId, setLoadedScoreId] = useState<number | null>(null);
   const [failedScoreId, setFailedScoreId] = useState<number | null>(null);
   const [progress, setProgress] = useState<{ scoreId: number; time: number } | null>(null);
   const activeScoreId = active.score?.hasReplay ? active.score.id : null;
   const started = activeScoreId !== null && progress?.scoreId === activeScoreId;
   const viewer = useReelViewer({ frameRef: player?.frameRef, scrollRef, revealed: started });
   const { playback, controlsVisible, send } = viewer;

   const upcomingScoreIds = items
      .slice(activeIndex + 1, activeIndex + 1 + LOAD_AHEAD)
      .flatMap(({ score }) => (score?.hasReplay && score.id !== activeScoreId ? [score.id.toString()] : []))
      .slice(0, PRELOAD_COUNT);

   const preload = useEffectEvent(() => {
      if (started && upcomingScoreIds.length > 0) send({ type: 'chroviewer:preload', scoreIds: upcomingScoreIds });
   });

   useEffect(() => preload(), [started, upcomingScoreIds.join()]);

   const pause = useEffectEvent(() => {
      if (playback) send({ type: 'chroviewer:pause' });
   });
   const leave = useEffectEvent(() => {
      if (!playback) return;
      pause();
      send({ type: 'chroviewer:controls', visible: false });
   });
   const settle = useEffectEvent(() => {
      markPostSeen(active.id);
      if (activeScoreId === null) return;
      if (activeScoreId === loadedScoreId) send({ type: 'chroviewer:play' });
      else setLoadedScoreId(activeScoreId);
   });

   useEffect(() => {
      leave();
      const timer = setTimeout(settle, REEL_SETTLE_MS);
      return () => clearTimeout(timer);
   }, [active.id]);

   useEffect(() => {
      const handleVisibility = () => document.hidden && pause();
      document.addEventListener('visibilitychange', handleVisibility);
      return () => document.removeEventListener('visibilitychange', handleVisibility);
   }, []);

   function handleViewerMessage(message: ViewerMessage) {
      viewer.handleMessage(message);
      switch (message.type) {
         case 'chroviewer:state':
            if (message.playing && loadedScoreId !== activeScoreId) send({ type: 'chroviewer:pause' });
            break;
         case 'chroviewer:time':
            setProgress({ scoreId: Number(message.scoreId), time: message.time });
            break;
         case 'chroviewer:failed':
            setFailedScoreId(loadedScoreId);
            break;
         case 'chroviewer:ended':
            if (!started) break;
            if (autoplayNext && !commentsOpen) stepReel(scrollRef, 1);
            else send({ type: 'chroviewer:seek', time: 0 });
      }
   }

   function skip(seconds: number) {
      if (!progress) return;
      const time = Math.max(0, progress.time + seconds);
      setProgress({ ...progress, time });
      send({ type: 'chroviewer:seek', time });
   }

   function togglePlay() {
      send({ type: playback?.playing ? 'chroviewer:pause' : 'chroviewer:play' });
   }

   useReelKeys((event) => {
      if (activeScoreId === null) return;
      if (event.key === 'ArrowLeft') skip(-SKIP_SECONDS);
      else if (event.key === 'ArrowRight') skip(SKIP_SECONDS);
      else if (event.key === ' ' && !(event.target instanceof HTMLButtonElement)) {
         event.preventDefault();
         togglePlay();
      }
   });

   return (
      <>
         {loadedScoreId !== null && <ReplayFrame scoreId={loadedScoreId} inFeed onMessageAction={handleViewerMessage} />}
         <ReelScroller name="feed-reel" scrollRef={scrollRef} viewer={viewer} header={header} onActiveIndexAction={onActiveIndexAction}>
            {items.map((item, index) => {
               const isActive = index === activeIndex;
               const revealed = progress !== null && item.score?.id === progress.scoreId;
               return (
                  <ReelPage
                     key={item.id}
                     item={item}
                     nearby={Math.abs(index - activeIndex) <= REEL_RENDER_AHEAD}
                     time={revealed ? progress.time : undefined}
                     loading={isActive && activeScoreId !== null && !revealed && failedScoreId !== activeScoreId}
                     paused={isActive && revealed && progress.time > 0 && playback?.playing === false}
                     controlsVisible={controlsVisible}
                     onShowControlsAction={viewer.showControls}
                     onTogglePlayAction={togglePlay}
                     onSkipAction={skip}
                     onHoldAction={(holding) => send({ type: 'chroviewer:rate', rate: holding ? 2 : 1 })}
                     onOpenCommentsAction={() => setCommentsOpen(true)}
                  />
               );
            })}
         </ReelScroller>
         <ReelComments item={active} open={commentsOpen} onOpenChange={setCommentsOpen} />
      </>
   );
}

interface ReelCommentsProps {
   item: FeedControllerGetFeedDataItem;
   open: boolean;
   onOpenChange: (open: boolean) => void;
}

function ReelComments({ item, open, onOpenChange }: ReelCommentsProps) {
   const t = useTranslations('comments');
   const desktop = useDesktopLayout('lg');

   if (!desktop) {
      return (
         <Drawer open={open} onOpenChange={onOpenChange}>
            <DrawerContent title={t('showComments')} className="h-[70dvh]">
               <FeedComments item={item} />
            </DrawerContent>
         </Drawer>
      );
   }

   return (
      <Sheet open={open} onOpenChange={onOpenChange}>
         <SheetContent overlay="transparent">
            <SheetTitle className="sr-only">{t('showComments')}</SheetTitle>
            <div className="mt-12 min-h-0 flex-1 overflow-y-auto px-4 pb-4">
               <FeedComments item={item} />
            </div>
         </SheetContent>
      </Sheet>
   );
}
