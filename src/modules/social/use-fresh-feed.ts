'use client';

import { useEffect, useEffectEvent, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { holdSeenPosts, useSeenPosts } from '@/modules/social/seen-posts';
import { api } from '@/shared/api/ApiInstance';
import type { FeedControllerGetFeedDataItem, FeedControllerGetFeedScope } from '@/shared/api/generated/ApiParams';
import { queryApiData } from '@/shared/result/api';

const FRESH_FEED_POLL_MS = 2 * 60_000;

type FeedEntry = FeedControllerGetFeedDataItem;

interface FreshFeedOptions {
   scope: FeedControllerGetFeedScope;
   view: 'feed' | 'reel';
   pages: FeedEntry[][] | undefined;
   complete: boolean;
   insertAfter?: number;
}

export function useFreshFeed({ scope, view, pages = [], complete, insertAfter = Infinity }: FreshFeedOptions) {
   const seenIds = useSeenPosts(scope, view);
   const enabled = scope !== 'you' && seenIds !== undefined && pages.length > 0;
   const loaded = seenIds ? holdSeenPosts(pages, seenIds, complete) : [];
   const [batches, setBatches] = useState<{ afterId: string | undefined; items: FeedEntry[] }[]>([]);
   const freshIds = new Set(batches.flatMap((batch) => batch.items.map((item) => item.id)));
   const items = [...new Map(loaded.map((item) => [item.id, item])).values()].filter((item) => !freshIds.has(item.id));
   for (const batch of batches) {
      items.splice(items.findIndex((item) => item.id === batch.afterId) + 1, 0, ...batch.items);
   }

   const { data: latest } = useQuery({
      queryKey: ['freshFeed', scope],
      queryFn: () => queryApiData(api.feed.feedControllerGetFeed({ scope })),
      refetchInterval: FRESH_FEED_POLL_MS,
      enabled
   });

   const addFresh = useEffectEvent((entries: FeedEntry[]) => {
      const knownIds = new Set([...pages.flat(), ...items].map((item) => item.id));
      const fresh = entries.filter((item) => !knownIds.has(item.id) && !seenIds?.has(item.id));
      if (fresh.length === 0) return;
      const afterId = items.at(Math.min(insertAfter, items.length - 1))?.id;
      setBatches((current) => [...current, { afterId, items: fresh }]);
   });

   useEffect(() => {
      if (enabled && latest) addFresh(latest.data);
   }, [enabled, latest]);

   return { items, isReady: seenIds !== undefined };
}
