'use client';

import { useRef, useState, type MouseEvent } from 'react';

import { useRouter } from '@tanstack/react-router';
import { ChartNoAxesColumn, MessageCircle } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { PlayerFollowButton } from '@/modules/player/operations/member/player-follow-button';
import { LiveAvatar } from '@/modules/player/shared/live-avatar';
import { ScoreStats } from '@/modules/scores/score-stats';
import { LinkedNames } from '@/modules/search/search-link';
import { setCommentLike, setScoreLike } from '@/modules/social/actions';
import { CommentContent } from '@/modules/social/comment-content';
import { CommentMenu } from '@/modules/social/comment-menu';
import { CommentSection } from '@/modules/social/comment-section';
import { FeedSentence, FeedTargetLink, getFeedTarget } from '@/modules/social/feed-target';
import { LikeButton } from '@/modules/social/like-button';
import { useMarkSeenInView } from '@/modules/social/seen-posts';
import { DifficultyPill } from '@/modules/songs/difficulty-pill';
import { ReplayFrame } from '@/modules/watch/replay-frame';
import { PlayBadge, ViewerBackdrop } from '@/modules/watch/viewer-frame';
import type { FeedControllerGetFeedDataItem } from '@/shared/api/generated/ApiParams';
import { CopyLinkButton } from '@/shared/components/copy-link-button';
import { CountryImage } from '@/shared/components/country-image';
import { DeviceDisplay } from '@/shared/components/device-display';
import { FadeInImage } from '@/shared/components/fade-in-image';
import { Time } from '@/shared/components/time';
import { buildSongInfoProps, formatAccuracy, formatNumber, formatPP, getHmdName, isLegacyAccuracyScore } from '@/shared/format/helpers';
import { isLeaderboardRanked } from '@/shared/format/styling';
import { getRouteHref } from '@/shared/url-state/route-location';

type FeedEntry = FeedControllerGetFeedDataItem;
type FeedLeaderboard = NonNullable<FeedEntry['leaderboard']>;
type FeedScore = NonNullable<FeedEntry['score']>;

interface FeedPostProps {
   item: FeedEntry;
   personal: boolean;
   playing: boolean;
   onPlayAction: () => void;
}

export function FeedPost({ item, personal, playing, onPlayAction }: FeedPostProps) {
   const { type, player, comment, score, leaderboard, detail, createdAt } = item;
   const isPlay = type === 'score' || type === 'numberOne';
   const engagement = getEngagement(item);
   const ref = useRef<HTMLElement>(null);
   const [commentsOpen, setCommentsOpen] = useState(false);
   useMarkSeenInView(ref, item.id);

   function openCommentsFirst(event: MouseEvent) {
      if (!engagement || commentsOpen || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      setCommentsOpen(true);
   }

   return (
      <article ref={ref} className="hover:bg-accent/20 relative flex gap-3 border-b px-4 py-3 transition-colors">
         <FeedTargetLink item={item} onClick={openCommentsFirst} />
         <LiveAvatar player={player} size={40} />
         <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
            <div className="flex items-start gap-2">
               {isPlay && <CountryImage country={player.country} size={20} className="relative z-10 h-6" />}
               <p className="text-muted-foreground min-w-0 flex-1 self-center text-sm leading-6">
                  <FeedSentence item={item} personal={personal} />{' '}
                  <span className="whitespace-nowrap">
                     · <Time date={createdAt} short className="relative z-10" />
                  </span>
               </p>
               {type === 'follow' && (
                  <div className="relative z-10">
                     <PlayerFollowButton playerId={player.id} followsViewer />
                  </div>
               )}
               {comment && type !== 'commentLike' && (
                  <div className="relative z-10">
                     <CommentMenu comment={comment} />
                  </div>
               )}
            </div>
            {comment && <CommentContent comment={comment} className="-mt-1" />}
            {detail && <p className="-mt-1 text-sm [overflow-wrap:anywhere] whitespace-pre-wrap">{detail}</p>}
            {leaderboard &&
               (isPlay && score ? (
                  <>
                     <FeedPlay leaderboard={leaderboard} score={score} />
                     <FeedReplay score={score} leaderboard={leaderboard} playing={playing} onPlayAction={onPlayAction} />
                  </>
               ) : (
                  <FeedMap leaderboard={leaderboard} score={score} />
               ))}
            {engagement && (
               <FeedActions item={item} engagement={engagement} open={commentsOpen} onToggleAction={() => setCommentsOpen(!commentsOpen)} />
            )}
         </div>
      </article>
   );
}

type Engagement = NonNullable<ReturnType<typeof getEngagement>>;

export function getEngagement({ type, comment, score, social }: FeedEntry) {
   if (comment) {
      if (type === 'commentLike' || type === 'commentReport') return null;
      return {
         liked: comment.liked,
         likeCount: comment.likeCount,
         viewCount: undefined,
         onLikeAction: (liked: boolean) => setCommentLike({ data: { id: comment.id, liked } })
      };
   }
   if (!score || !social) return null;
   return {
      liked: social.liked,
      likeCount: social.likeCount,
      viewCount: score.hasReplay ? score.replayViewCount : undefined,
      onLikeAction: (liked: boolean) => setScoreLike({ data: { id: score.id, liked } })
   };
}

interface FeedActionsProps {
   item: FeedEntry;
   engagement: Engagement;
   open: boolean;
   onToggleAction: () => void;
}

function FeedActions({ item, engagement, open, onToggleAction }: FeedActionsProps) {
   const t = useTranslations();
   const router = useRouter();
   const { liked, likeCount, viewCount, onLikeAction } = engagement;

   return (
      <div className="relative z-10 flex flex-col gap-2">
         <div className="-mx-2 flex items-center justify-between">
            <Button
               type="button"
               variant="muted"
               size="sm"
               pill
               className="cursor-pointer"
               aria-expanded={open}
               aria-label={t('comments.showComments')}
               onClick={onToggleAction}
            >
               <MessageCircle />
               {item.commentCount > 0 && <span className="tabular-nums">{formatNumber(item.commentCount)}</span>}
            </Button>
            <LikeButton variant="muted" size="sm" pill liked={liked} count={likeCount} onToggleAction={onLikeAction} />
            {viewCount !== undefined && (
               <span
                  className="text-muted-foreground inline-flex items-center gap-1.5 px-2.5 text-sm tabular-nums"
                  title={t('score.replayViews', { count: viewCount })}
               >
                  <ChartNoAxesColumn className="size-4" />
                  {formatNumber(viewCount)}
               </span>
            )}
            <CopyLinkButton path={getRouteHref(router, getFeedTarget(item))} variant="muted" />
         </div>
         {open && (
            <div className="border-t pt-3">
               <FeedComments item={item} />
            </div>
         )}
      </div>
   );
}

export function FeedComments({ item: { comment, score, leaderboard } }: { item: FeedEntry }) {
   if (score) return <CommentSection target={{ scoreId: score.id }} pinnedId={comment?.id} />;
   return leaderboard && <CommentSection target={{ leaderboardId: leaderboard.id }} pinnedId={comment?.id} />;
}

function FeedReplay({
   score,
   leaderboard,
   playing,
   onPlayAction
}: {
   score: FeedScore;
   leaderboard: FeedLeaderboard;
   playing: boolean;
   onPlayAction: () => void;
}) {
   const t = useTranslations('score');

   return (
      <div className="relative aspect-video overflow-hidden rounded-xl border bg-black">
         <ViewerBackdrop src={leaderboard.map.coverUrl}>
            <FadeInImage src={leaderboard.map.coverUrl} alt="" width={176} height={176} className="size-44 rounded-lg object-cover shadow-2xl" />
         </ViewerBackdrop>
         {score.hasReplay && (
            <div className="absolute inset-0 z-10">
               {playing ? (
                  <ReplayFrame scoreId={score.id} />
               ) : (
                  <button
                     type="button"
                     onClick={onPlayAction}
                     aria-label={t('watchReplay')}
                     className="absolute inset-0 flex cursor-pointer items-center justify-center"
                  >
                     <PlayBadge />
                  </button>
               )}
            </div>
         )}
      </div>
   );
}

function FeedPlay({ leaderboard, score }: { leaderboard: FeedLeaderboard; score: FeedScore }) {
   const t = useTranslations('common');
   const song = buildSongInfoProps(leaderboard);

   return (
      <div className="-mt-1.5 flex flex-col">
         <p className="text-muted-foreground truncate leading-6">
            <span className="text-foreground font-semibold">
               <MapTitle rank={score.rank} title={song.songName} />
            </span>{' '}
            {t('by')} {song.songAuthorName}
         </p>
         <p className="text-muted-foreground relative z-10 w-fit max-w-full truncate text-xs leading-5 first-letter:uppercase">
            {t('mappedBy')} <LinkedNames name={song.levelAuthorName} splitCommas />
         </p>
         <div className="relative z-10 mt-1.5 flex w-fit flex-wrap items-center gap-1.5">
            <DifficultyPill
               className="static h-auto self-stretch rounded-md px-2 text-xs"
               difficultyValue={song.difficultyValue}
               difficultyName={song.difficultyName}
               starValue={song.starValue}
            />
            <ScoreStats
               score={score}
               showAccuracy={leaderboard.maxScore > 0}
               showPP={isLeaderboardRanked(leaderboard)}
               legacyAccuracy={isLegacyAccuracyScore(score.createdAt)}
               className="flex-row gap-1.5 lg:items-center [&>div]:mb-0 [&>div]:gap-1.5"
            />
            <DeviceDisplay
               hmd={getHmdName(score.device, score.legacyHmdId)}
               controllerLeft={score.device?.controllerLeft}
               controllerRight={score.device?.controllerRight}
            />
         </div>
      </div>
   );
}

function FeedMap({ leaderboard, score }: { leaderboard: FeedLeaderboard; score: FeedEntry['score'] }) {
   const song = buildSongInfoProps(leaderboard);

   return (
      <div className="flex min-w-0 items-center gap-3 rounded-xl border p-2.5">
         <FadeInImage src={song.coverImage} alt="" width={44} height={44} className="size-11 shrink-0 rounded-md object-cover" />
         <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
               <MapTitle rank={score?.rank} title={song.songName} />
            </p>
            <p className="text-muted-foreground truncate text-xs">{song.levelAuthorName}</p>
         </div>
         {score && (
            <div className="flex shrink-0 flex-col items-end text-xs font-semibold tabular-nums">
               <FeedScoreStats leaderboard={leaderboard} score={score} />
            </div>
         )}
         <DifficultyPill
            className="static shrink-0"
            difficultyValue={song.difficultyValue}
            difficultyName={song.difficultyName}
            starValue={song.starValue}
         />
      </div>
   );
}

export function MapTitle({ rank, title }: { rank?: number; title: string }) {
   const t = useTranslations('feed');
   if (rank === undefined) return title;
   return t.rich('rankOnMap', { place: rank, title, rank: (children) => <span className="text-primary">{children}</span> });
}

export function FeedScoreStats({ leaderboard, score }: { leaderboard: FeedLeaderboard; score: FeedScore }) {
   return (
      <>
         {isLeaderboardRanked(leaderboard) && <span className="text-score-pp">{formatPP(score.pp)}pp</span>}
         {leaderboard.maxScore > 0 && <span className="text-score-accuracy-good">{formatAccuracy(score.accuracy * 100)}</span>}
      </>
   );
}
