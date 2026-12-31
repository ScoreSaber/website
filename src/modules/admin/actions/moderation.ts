import { createServerFn } from '@tanstack/react-start';

import type {
   ModerationControllerGetCommentReportsParams,
   ModerationControllerGetEventsParams,
   ModerationControllerGetPlayerReportsParams,
   ModerationControllerGetRestrictedPlayersParams
} from '@/shared/api/generated/Api';
import { api } from '@/shared/api/server-api';
import { actionResultVoid } from '@/shared/result/action';
import { pageApiData } from '@/shared/result/api';
import { toInt64PathParam } from '@/shared/url-state/params';

export const getCommentReports = createServerFn({ method: 'GET' })
   .validator((query: ModerationControllerGetCommentReportsParams) => query)
   .handler(({ data: query }) => pageApiData(api.moderation.moderationControllerGetCommentReports(query)));

export const getPlayerReports = createServerFn({ method: 'GET' })
   .validator((query: ModerationControllerGetPlayerReportsParams) => query)
   .handler(({ data: query }) => pageApiData(api.moderation.moderationControllerGetPlayerReports(query)));

export const getModerationEvents = createServerFn({ method: 'GET' })
   .validator((query: ModerationControllerGetEventsParams) => query)
   .handler(({ data: query }) => pageApiData(api.moderation.moderationControllerGetEvents(query)));

export const getRestrictedPlayers = createServerFn({ method: 'GET' })
   .validator((query: ModerationControllerGetRestrictedPlayersParams) => query)
   .handler(({ data: query }) => pageApiData(api.moderation.moderationControllerGetRestrictedPlayers(query)));

export const resolveCommentReports = createServerFn({ method: 'POST' })
   .validator((commentId: number) => commentId)
   .handler(({ data: id }) => actionResultVoid(api.moderation.moderationControllerResolveCommentReports({ id })));

export const resolvePlayerReports = createServerFn({ method: 'POST' })
   .validator((playerId: string) => playerId)
   .handler(({ data }) => actionResultVoid(api.moderation.moderationControllerResolvePlayerReports({ id: toInt64PathParam(data) })));
