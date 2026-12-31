'use client';

import { useState } from 'react';

import { useRouter } from '@tanstack/react-router';
import { ChartNoAxesColumn, MessageCircle } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { PlayerFollowButton } from '@/modules/player/operations/member/player-follow-button';
import { LiveAvatar } from '@/modules/player/shared/live-avatar';
import { setCommentLike, setScoreLike } from '@/modules/social/actions';
import { CommentContent } from '@/modules/social/comment-content';
import { CommentItem, CommentReplies } from '@/modules/social/comment-item';
import { CommentMenu } from '@/modules/social/comment-menu';
import { CommentSection } from '@/modules/social/comment-section';
import { FeedSentence, FeedTargetLink, getFeedTarget } from '@/modules/social/feed-target';
import { LikeButton } from '@/modules/social/like-button';
import { NewComment } from '@/modules/social/new-comment';
import { useCommentThread } from '@/modules/social/queries';
import { DifficultyPill } from '@/modules/songs/difficulty-pill';
import { ReplayFrame } from '@/modules/watch/replay-frame';
import { PlayBadge, ViewerBackdrop } from '@/modules/watch/viewer-frame';
import type { FeedControllerGetFeedDataItem } from '@/shared/api/generated/ApiParams';
import { CopyLinkButton } from '@/shared/components/copy-link-button';
import { FadeInImage } from '@/shared/components/fade-in-image';
import { Time } from '@/shared/components/time';
import { buildSongInfoProps, formatAccuracy, formatNumber, formatPP } from '@/shared/format/helpers';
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

   return (
      <article className="hover:bg-accent/20 relative flex gap-3 border-b px-4 py-3 transition-colors">
         <FeedTargetLink item={item} />
         <LiveAvatar player={player} size={40} />
         <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
            <div className="flex items-start gap-2">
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
            {leaderboard && (
               <div className="overflow-hidden rounded-xl border">
                  {isPlay && score && <FeedReplay score={score} leaderboard={leaderboard} playing={playing} onPlayAction={onPlayAction} />}
                  <FeedMap leaderboard={leaderboard} score={score} showCover={!isPlay} />
               </div>
            )}
            {engagement && <FeedActions item={item} engagement={engagement} />}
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
         replyCount: comment.replyCount,
         viewCount: undefined,
         onLikeAction: (liked: boolean) => setCommentLike({ data: { id: comment.id, liked } })
      };
   }
   if (!score || !social) return null;
   return {
      liked: social.liked,
      likeCount: social.likeCount,
      replyCount: social.commentCount,
      viewCount: score.hasReplay ? score.replayViewCount : undefined,
      onLikeAction: (liked: boolean) => setScoreLike({ data: { id: score.id, liked } })
   };
}

function FeedActions({ item, engagement }: { item: FeedEntry; engagement: Engagement }) {
   const t = useTranslations();
   const router = useRouter();
   const [open, setOpen] = useState(false);
   const { liked, likeCount, replyCount, viewCount, onLikeAction } = engagement;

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
               aria-label={t(getThread(item) ? 'comments.showReplies' : 'comments.showComments')}
               onClick={() => setOpen(!open)}
            >
               <MessageCircle />
               {replyCount > 0 && <span className="tabular-nums">{formatNumber(replyCount)}</span>}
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

function getThread({ comment, others }: FeedEntry) {
   return others === 0 ? comment : null;
}

export function FeedComments({ item }: { item: FeedEntry }) {
   const { score, leaderboard } = item;
   const thread = getThread(item);

   if (thread) return <FeedThread comment={thread} />;
   if (score) return <CommentSection target={{ scoreId: score.id }} />;
   return leaderboard && <CommentSection target={{ leaderboardId: leaderboard.id }} />;
}

function FeedThread({ comment: { id, parentId } }: { comment: NonNullable<FeedEntry['comment']> }) {
   const { data: thread } = useCommentThread(parentId === null ? undefined : id);

   return (
      <div className="flex flex-col gap-4">
         {thread && <CommentItem comment={thread.comment} compact />}
         <CommentReplies parentId={parentId ?? id} />
         <NewComment target={{ parentId: id }} />
      </div>
   );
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
      <div className="relative aspect-video overflow-hidden border-b bg-black">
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

function FeedMap({ leaderboard, score, showCover }: { leaderboard: FeedLeaderboard; score: FeedEntry['score']; showCover: boolean }) {
   const song = buildSongInfoProps(leaderboard);

   return (
      <div className="flex min-w-0 items-center gap-3 p-2.5">
         {showCover && <FadeInImage src={song.coverImage} alt="" width={44} height={44} className="size-11 shrink-0 rounded-md object-cover" />}
         <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{song.songName}</p>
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

export function FeedScoreStats({ leaderboard, score }: { leaderboard: FeedLeaderboard; score: FeedScore }) {
   return (
      <>
         {isLeaderboardRanked(leaderboard) ? (
            <span className="text-score-pp">{formatPP(score.pp)}pp</span>
         ) : (
            <span className="text-muted-foreground">#{formatNumber(score.rank)}</span>
         )}
         {leaderboard.maxScore > 0 && <span className="text-score-accuracy-good">{formatAccuracy(score.accuracy * 100)}</span>}
      </>
   );
}
