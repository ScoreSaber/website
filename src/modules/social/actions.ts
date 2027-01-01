import { createServerFn } from '@tanstack/react-start';

import type { CommentControllerCreateCommentPayload, CommentControllerReportCommentPayload } from '@/shared/api/generated/Api';
import { api } from '@/shared/api/server-api';
import { actionResultVoid } from '@/shared/result/action';

export type CommentReportReason = CommentControllerReportCommentPayload['reason'];

export const createComment = createServerFn({ method: 'POST' })
   .validator((data: CommentControllerCreateCommentPayload) => data)
   .handler(({ data }) => actionResultVoid(api.comments.commentControllerCreateComment(data)));

export const editComment = createServerFn({ method: 'POST' })
   .validator((data: { id: number; content: string }) => data)
   .handler(({ data: { id, content } }) => actionResultVoid(api.comments.commentControllerEditComment({ id }, { content })));

export const deleteComment = createServerFn({ method: 'POST' })
   .validator((id: number) => id)
   .handler(({ data: id }) => actionResultVoid(api.comments.commentControllerDeleteComment({ id })));

export const reportComment = createServerFn({ method: 'POST' })
   .validator((data: { id: number; reason: CommentReportReason; details: string }) => data)
   .handler(({ data: { id, ...payload } }) => actionResultVoid(api.comments.commentControllerReportComment({ id }, payload)));

export const setCommentLike = createServerFn({ method: 'POST' })
   .validator((data: { id: number; liked: boolean }) => data)
   .handler(({ data: { id, liked } }) =>
      actionResultVoid(liked ? api.comments.commentControllerLikeComment({ id }) : api.comments.commentControllerUnlikeComment({ id }))
   );

export const setScoreLike = createServerFn({ method: 'POST' })
   .validator((data: { id: number; liked: boolean }) => data)
   .handler(({ data: { id, liked } }) =>
      actionResultVoid(liked ? api.score.scoreControllerLikeScore({ id }) : api.score.scoreControllerUnlikeScore({ id }))
   );

export const markFeedSeen = createServerFn({ method: 'POST' }).handler(() => actionResultVoid(api.feed.feedControllerMarkSeen()));

export const markPostsSeen = createServerFn({ method: 'POST' })
   .validator((ids: string[]) => ids)
   .handler(({ data: ids }) => actionResultVoid(api.feed.feedControllerMarkPostsSeen({ ids })));

export const setHideReports = createServerFn({ method: 'POST' })
   .validator((hideReports: boolean) => hideReports)
   .handler(({ data: hideReports }) => actionResultVoid(api.feed.feedControllerUpdateSettings({ hideReports })));
