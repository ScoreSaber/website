'use client';

import type { MouseEventHandler } from 'react';

import { Link, linkOptions } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { useAuth } from '@/modules/auth';
import { PlayerName } from '@/modules/social/player-name';
import type { FeedControllerGetFeedDataItem } from '@/shared/api/generated/ApiParams';

type FeedEntry = FeedControllerGetFeedDataItem;
type FeedComment = NonNullable<FeedEntry['comment']>;

const TOP_PLAY_MIN_WEIGHT = 0.6;

export function getCommentTarget({ id, scoreId, leaderboardId }: Pick<FeedComment, 'id' | 'scoreId' | 'leaderboardId'>, mapId: number) {
   if (scoreId !== null) return linkOptions({ to: '/score/$scoreId', params: { scoreId }, search: { comment: id } });
   return linkOptions({
      to: '/map/$id/difficulty/$leaderboardId',
      params: { id: mapId, leaderboardId },
      search: { page: 1, tab: 'comments', comment: id }
   });
}

export function getFeedTarget({ type, player, comment, score, leaderboard, subject }: FeedEntry) {
   if (type === 'commentReport') return linkOptions({ to: '/admin/comments' });
   if (type === 'playerReport') return linkOptions({ to: '/admin/reports' });
   if (comment && leaderboard) return getCommentTarget(comment, leaderboard.map.id);
   if (score) return linkOptions({ to: '/score/$scoreId', params: { scoreId: score.id } });
   return linkOptions({ to: '/u/$playerId', params: { playerId: (subject ?? player).id } });
}

export function FeedTargetLink({ item, onClick }: { item: FeedEntry; onClick?: MouseEventHandler<HTMLAnchorElement> }) {
   const t = useTranslations('feed');
   return <Link {...getFeedTarget(item)} aria-label={t('open')} onClick={onClick} className="rounded-inherit absolute inset-0" />;
}

export function FeedSentence({ item, personal = false }: { item: FeedEntry; personal?: boolean }) {
   const t = useTranslations('feed.items');
   const { user } = useAuth();
   const { player, comment, score, others, views } = item;
   const subject = item.subject ?? comment?.player;

   return t.rich(getMessageKey(item, personal, user?.id), {
      others,
      views: views ?? 0,
      player: () => <PlayerName player={player} />,
      subject: () => subject && <PlayerName player={subject} />,
      owner: () => score && <PlayerName player={score.player} />,
      rank: (children) => <span className="text-primary font-semibold">{children}</span>
   });
}

function getMessageKey({ type, player, comment, score, others }: FeedEntry, personal: boolean, viewerId: string | undefined) {
   if (type === 'score' && score && score.weight >= TOP_PLAY_MIN_WEIGHT) return 'topPlay';
   if (type !== 'comment') return type;

   if (personal) return comment?.parentId ? 'replyYou' : 'commentYou';
   if (others > 0) return score ? 'discussScore' : 'discussLeaderboard';
   if (comment?.parentId) return 'reply';
   if (!score) return 'commentLeaderboard';
   if (score.player.id === player.id) return 'commentOwn';
   if (score.player.id === viewerId) return 'commentYou';
   return 'commentScore';
}
