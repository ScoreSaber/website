import { createServerFn } from '@tanstack/react-start';

import { api } from '@/shared/api/server-api';
import { actionResultVoid } from '@/shared/result/action';

export const recordReplayView = createServerFn({ method: 'POST' })
   .validator((scoreId: number) => scoreId)
   .handler(({ data: id }) => actionResultVoid(api.score.scoreControllerRecordReplayView({ id })));

export const setScoreVideo = createServerFn({ method: 'POST' })
   .validator((data: { id: number; url: string | null }) => data)
   .handler(({ data: { id, url } }) =>
      actionResultVoid(url === null ? api.score.scoreControllerRemoveScoreVideo({ id }) : api.score.scoreControllerSetScoreVideo({ id }, { url }))
   );
