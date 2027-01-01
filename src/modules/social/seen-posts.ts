'use client';

import { useEffect, useEffectEvent, type RefObject } from 'react';

import { useQuery } from '@tanstack/react-query';
import { Result } from 'better-result';
import { z } from 'zod';

import { useAuth } from '@/modules/auth';
import { markPostsSeen } from '@/modules/social/actions';
import { api } from '@/shared/api/ApiInstance';
import type { FeedControllerGetFeedDataItem, FeedControllerGetFeedScope } from '@/shared/api/generated/ApiParams';
import { optionalApiData } from '@/shared/result/api';
import { readStorageJson, writeStorageJson } from '@/shared/result/storage';

const SEEN_KEY = 'feed-seen-posts';
const MAX_SEEN = 300;
const SEND_DELAY_MS = 2000;
const HOLD_PAGES = 2;

type FeedEntry = FeedControllerGetFeedDataItem;

const unsentIds = new Set<string>();

function sendSeenPosts() {
   if (unsentIds.size === 0) return;
   const data = [...unsentIds];
   unsentIds.clear();
   void markPostsSeen({ data, fetch: (input, init) => fetch(input, { ...init, keepalive: true }) }).catch(() => undefined);
}

function queueSeenPost(id: string) {
   if (unsentIds.size === 0) window.setTimeout(sendSeenPosts, SEND_DELAY_MS);
   unsentIds.add(id);
   document.addEventListener('visibilitychange', sendSeenPosts);
}

function readLocalSeenPosts() {
   return Result.unwrapOr(readStorageJson(SEEN_KEY, z.array(z.string())), null) ?? [];
}

export function useMarkPostSeen() {
   const { user } = useAuth();
   return (id: string) => {
      if (user) queueSeenPost(id);
      else writeStorageJson(SEEN_KEY, [...readLocalSeenPosts().filter((seenId) => seenId !== id), id].slice(-MAX_SEEN));
   };
}

export function useSeenPosts(scope: FeedControllerGetFeedScope, view: 'feed' | 'reel') {
   const { user } = useAuth();
   const { data } = useQuery({
      queryKey: ['seenPosts', view, scope, user?.id],
      queryFn: async () => {
         if (scope === 'you') return new Set<string>();
         if (!user) return new Set(readLocalSeenPosts());
         const seen = await optionalApiData(api.feed.feedControllerGetSeenPosts());
         return new Set(seen?.ids);
      },
      staleTime: Infinity
   });
   return data;
}

export function useMarkSeenInView(ref: RefObject<HTMLElement | null>, id: string) {
   const markSeen = useEffectEvent(useMarkPostSeen());

   useEffect(() => {
      if (!ref.current) return;
      const observer = new IntersectionObserver(
         ([entry]) => {
            if (!entry.isIntersecting) return;
            markSeen(id);
            observer.disconnect();
         },
         { threshold: 0.5 }
      );
      observer.observe(ref.current);
      return () => observer.disconnect();
   }, [ref, id]);
}

export function holdSeenPosts(pages: FeedEntry[][], seenIds: Set<string>, complete: boolean) {
   const held = pages.map((page) => page.filter((item) => seenIds.has(item.id)));
   const ordered = pages.flatMap((page, index) => [...page.filter((item) => !seenIds.has(item.id)), ...(held[index - HOLD_PAGES] ?? [])]);
   return complete ? [...ordered, ...held.slice(-HOLD_PAGES).flat()] : ordered;
}
