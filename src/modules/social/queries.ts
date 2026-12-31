'use client';

import { infiniteQueryOptions, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/modules/auth';
import { markFeedSeen } from '@/modules/social/actions';
import { api } from '@/shared/api/ApiInstance';
import type { CommentControllerGetCommentsSort, FeedControllerGetFeedScope } from '@/shared/api/generated/ApiParams';
import { unwrapAction } from '@/shared/result/action';
import { optionalApiData, queryApiData } from '@/shared/result/api';

const FEED_STATUS_POLL_MS = 60_000;

export type CommentTarget = { scoreId: number } | { leaderboardId: number } | { parentId: number };

export function useComments(target: CommentTarget, sort?: CommentControllerGetCommentsSort) {
   return useInfiniteQuery({
      queryKey: ['comments', target, sort],
      queryFn: ({ pageParam }) => queryApiData(api.comments.commentControllerGetComments({ ...target, sort, page: pageParam })),
      initialPageParam: 1,
      getNextPageParam: ({ metadata }) => (metadata.page < metadata.totalPages ? metadata.page + 1 : undefined),
      select: ({ pages }) => ({ comments: pages.flatMap((page) => page.data), total: pages[0].totalComments })
   });
}

export function useCommentThread(commentId: number | undefined) {
   return useQuery({
      queryKey: ['comments', 'thread', commentId],
      queryFn: () => optionalApiData(api.comments.commentControllerGetComment({ id: commentId ?? 0 })),
      enabled: commentId !== undefined
   });
}

export function feedQuery(scope: FeedControllerGetFeedScope, view: 'feed' | 'reel') {
   return infiniteQueryOptions({
      queryKey: [view, scope],
      queryFn: ({ pageParam }) => queryApiData(api.feed.feedControllerGetFeed({ scope, before: pageParam || undefined })),
      initialPageParam: '',
      getNextPageParam: ({ nextCursor }) => nextCursor ?? undefined
   });
}

export function useFeedStatus() {
   const { user } = useAuth();
   return useQuery({
      queryKey: ['feedStatus'],
      queryFn: () => queryApiData(api.feed.feedControllerGetStatus()),
      refetchInterval: FEED_STATUS_POLL_MS,
      staleTime: FEED_STATUS_POLL_MS / 2,
      enabled: user !== null
   });
}

export function useMarkFeedSeen() {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: async () => unwrapAction(await markFeedSeen()),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ['feedStatus'] })
   });
}

export function useRefreshSocial() {
   const queryClient = useQueryClient();
   return () => Promise.all(['comments', 'feed', 'feedStatus'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
}
