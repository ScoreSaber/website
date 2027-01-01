'use client';

import { useRef } from 'react';

import { getRouteApi, useRouter } from '@tanstack/react-router';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { LiveAvatar } from '@/modules/player/shared/live-avatar';
import { CommentContent } from '@/modules/social/comment-content';
import { FeedScoreStats, getEngagement } from '@/modules/social/feed-post';
import { FeedSentence, FeedTargetLink, getFeedTarget } from '@/modules/social/feed-target';
import { LikeButton } from '@/modules/social/like-button';
import { ReelGestures } from '@/modules/social/reel/reel-gestures';
import { ReelCaption, ReelFollowButton, ReelPoster } from '@/modules/social/reel/reel-layout';
import { ReelMap } from '@/modules/social/reel/reel-map';
import { ReelShareButton } from '@/modules/social/reel/reel-share-button';
import { PlayBadge } from '@/modules/watch/viewer-frame';
import type { FeedControllerGetFeedDataItem } from '@/shared/api/generated/ApiParams';
import { Time } from '@/shared/components/time';
import { buildSongInfoProps, formatNumber } from '@/shared/format/helpers';
import { useDesktopLayout } from '@/shared/ui-adjacent/viewport';
import { getRouteHref } from '@/shared/url-state/route-location';

const playerRoute = getRouteApi('/u/$playerId');
const scoreRoute = getRouteApi('/score/$scoreId');

interface ReelPageProps {
   item: FeedControllerGetFeedDataItem;
   nearby: boolean;
   time: number | undefined;
   loading: boolean;
   paused: boolean;
   controlsVisible: boolean;
   onShowControlsAction: () => void;
   onTogglePlayAction: () => void;
   onSkipAction: (seconds: number) => void;
   onHoldAction: (holding: boolean) => void;
   onOpenCommentsAction: () => void;
}

export function ReelPage({
   item,
   nearby,
   time,
   loading,
   paused,
   controlsVisible,
   onShowControlsAction,
   onTogglePlayAction,
   onSkipAction,
   onHoldAction,
   onOpenCommentsAction
}: ReelPageProps) {
   const t = useTranslations();
   const router = useRouter();
   const desktop = useDesktopLayout('lg');
   const likeRef = useRef<() => void>(null);
   const { player, comment, score, leaderboard, createdAt } = item;
   const engagement = getEngagement(item);
   const song = leaderboard && buildSongInfoProps(leaderboard);

   return (
      <article className="relative h-full snap-start snap-always overflow-hidden">
         <ReelPoster src={nearby ? leaderboard?.map.coverUrl : undefined} revealed={time !== undefined} loading={loading} />
         {score?.hasReplay ? (
            <ReelGestures
               onTapAction={paused ? onTogglePlayAction : onShowControlsAction}
               onHoverAction={onShowControlsAction}
               onSkipAction={onSkipAction}
               onLikeAction={() => likeRef.current?.()}
               onHoldAction={onHoldAction}
            />
         ) : (
            <FeedTargetLink item={item} />
         )}
         {paused && !controlsVisible && (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
               <PlayBadge />
            </span>
         )}

         <ReelCaption
            raised={controlsVisible}
            rail={
               <>
                  <div className="relative mb-2 flex">
                     <LiveAvatar player={player} size={44} />
                     <playerRoute.Link
                        params={{ playerId: player.id }}
                        aria-label={player.name}
                        className="absolute inset-0 cursor-pointer rounded-full"
                     />
                  </div>
                  {engagement && (
                     <>
                        <LikeButton
                           variant="reel"
                           size="reel"
                           liked={engagement.liked}
                           count={engagement.likeCount}
                           onToggleAction={engagement.onLikeAction}
                           likeRef={likeRef}
                        />
                        <Button type="button" variant="reel" size="reel" aria-label={t('comments.showComments')} onClick={onOpenCommentsAction}>
                           <MessageCircle />
                           {item.commentCount > 0 && <span className="tabular-nums">{formatNumber(item.commentCount)}</span>}
                        </Button>
                     </>
                  )}
                  <ReelShareButton path={getRouteHref(router, getFeedTarget(item))} />
               </>
            }
            action={
               score?.hasReplay && (
                  <Button
                     nativeButton={false}
                     render={<scoreRoute.Link params={{ scoreId: score.id }} search={{ time: time || undefined }} />}
                     variant={desktop ? 'overlay' : 'default'}
                     size={desktop ? 'sm' : 'default'}
                     pill={desktop}
                     className="pointer-events-auto cursor-pointer lg:self-start"
                  >
                     {t('feed.viewScore')}
                     <ArrowRight />
                  </Button>
               )
            }
         >
            <div className="flex items-center gap-2.5">
               <p className="min-w-0 text-sm text-white/80">
                  <FeedSentence item={item} />{' '}
                  <span className="whitespace-nowrap">
                     · <Time date={createdAt} short />
                  </span>
               </p>
               <ReelFollowButton playerId={player.id} />
            </div>
            {comment && <CommentContent comment={comment} className="line-clamp-4" />}
            {leaderboard && song && (
               <ReelMap
                  map={leaderboard.map}
                  leaderboardId={leaderboard.id}
                  difficulty={{ label: song.difficultyName, rank: song.difficultyValue, stars: song.starValue }}
                  rank={score?.rank}
                  stats={score && <FeedScoreStats leaderboard={leaderboard} score={score} />}
               />
            )}
         </ReelCaption>
      </article>
   );
}
