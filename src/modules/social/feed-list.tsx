'use client';

import { useEffect, useRef, useState } from 'react';

import { useInfiniteQuery } from '@tanstack/react-query';
import { Loader2, Rss } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { FeedPost } from '@/modules/social/feed-post';
import { groupLikes } from '@/modules/social/group-likes';
import { feedQuery, useMarkFeedSeen } from '@/modules/social/queries';
import { useFreshFeed } from '@/modules/social/use-fresh-feed';
import type { FeedControllerGetFeedScope } from '@/shared/api/generated/ApiParams';

export function FeedList({ scope, shownIds }: { scope: FeedControllerGetFeedScope; shownIds?: Set<string> }) {
   const t = useTranslations('feed');
   const { mutate: markSeen } = useMarkFeedSeen();
   const [playingId, setPlayingId] = useState<string | null>(null);
   const { data, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useInfiniteQuery(feedQuery(scope, 'feed'));
   const feed = useFreshFeed({ scope, view: 'feed', pages: data?.pages.map((page) => page.data), complete: !hasNextPage });
   const items = feed.items.filter((item) => !shownIds?.has(item.id));

   const seen = scope === 'you' && data !== undefined;

   useEffect(() => {
      if (seen) markSeen();
   }, [seen, markSeen]);

   if (isPending || !feed.isReady) return <Loader2 className="text-muted-foreground/40 mx-auto my-16 size-6 animate-spin" />;
   if (isError) return <p className="text-destructive py-16 text-center text-sm">{t('failedToLoad')}</p>;

   return (
      <div>
         {groupLikes(items).map((item) => (
            <FeedPost
               key={item.id}
               item={item}
               personal={scope === 'you'}
               playing={playingId === item.id}
               onPlayAction={() => setPlayingId(item.id)}
            />
         ))}
         {hasNextPage && <LoadMore loading={isFetchingNextPage} onVisibleAction={fetchNextPage} />}
         {!hasNextPage && items.length === 0 && (
            <div className="text-muted-foreground flex flex-col items-center gap-2 py-16 text-center">
               <Rss className="size-8 opacity-20" />
               <p className="text-sm font-medium">{t(`empty.${scope}`)}</p>
            </div>
         )}
         {!hasNextPage && scope === 'following' && (
            <>
               <h2 className="border-b px-4 py-3 text-lg font-bold">{t('more')}</h2>
               <FeedList scope="everyone" shownIds={new Set(items.map((item) => item.id))} />
            </>
         )}
      </div>
   );
}

function LoadMore({ loading, onVisibleAction }: { loading: boolean; onVisibleAction: () => void }) {
   const ref = useRef<HTMLDivElement>(null);

   useEffect(() => {
      if (!ref.current || loading) return;
      const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && onVisibleAction(), { rootMargin: '800px' });
      observer.observe(ref.current);
      return () => observer.disconnect();
   }, [loading, onVisibleAction]);

   return (
      <div ref={ref} className="flex h-20 items-center justify-center">
         <Loader2 className="text-muted-foreground/40 size-5 animate-spin" />
      </div>
   );
}
