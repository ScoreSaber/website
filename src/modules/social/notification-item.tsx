import { useTranslations } from 'use-intl';

import { LiveAvatar } from '@/modules/player/shared/live-avatar';
import { CommentContent } from '@/modules/social/comment-content';
import { FeedSentence, FeedTargetLink } from '@/modules/social/feed-target';
import type { FeedControllerGetFeedDataItem } from '@/shared/api/generated/ApiParams';
import { Time } from '@/shared/components/time';

interface NotificationItemProps {
   item: FeedControllerGetFeedDataItem;
   unread: boolean;
   onNavigateAction: () => void;
}

export function NotificationItem({ item, unread, onNavigateAction }: NotificationItemProps) {
   const t = useTranslations('feed.notifications');
   const { player, comment, leaderboard, detail, createdAt } = item;

   return (
      <article className="hover:bg-accent/40 relative flex gap-3 border-b px-4 py-3.5 transition-colors last:border-b-0">
         <FeedTargetLink item={item} onClick={onNavigateAction} />
         <LiveAvatar player={player} size={28} />
         <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
            <p className="text-muted-foreground text-sm leading-snug">
               <FeedSentence item={item} personal /> <Time date={createdAt} short className="relative z-10 text-xs opacity-70" />
            </p>
            {comment && <CommentContent comment={comment} className="line-clamp-2" />}
            {detail && <p className="line-clamp-2 text-sm [overflow-wrap:anywhere]">{detail}</p>}
            {leaderboard && <p className="text-muted-foreground truncate text-xs">{leaderboard.map.songName}</p>}
         </div>
         {unread && <span role="img" aria-label={t('unread')} className="bg-primary mt-1.5 size-2 shrink-0 rounded-full" />}
      </article>
   );
}
