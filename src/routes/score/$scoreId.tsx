import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { PlayerLivePresenceProvider } from '@/modules/player/profile/player-live-presence-indicator';
import { ScoreWatch } from '@/modules/scores/watch/score-watch';
import { ReplayPlayerProvider } from '@/modules/watch/replay-player';
import { api, publicApi } from '@/shared/api/server-api';
import { getScoreCardImageUrl } from '@/shared/arcviewer-url';
import { PageError } from '@/shared/components/error/page-error';
import { formatAccuracy } from '@/shared/format/helpers';
import { getDifficultyLabel } from '@/shared/format/strings';
import { optionalApiData, pageApiData, pageDataOk } from '@/shared/result/api';
import { buildSeoHead } from '@/shared/seo/metadata';
import { isNumber, requestOrNotFound, toInt64PathParam } from '@/shared/url-state/params';
import { SetPageBackground } from '@/shell/background/page-background-provider';

const scoreParamsSchema = z.object({ scoreId: isNumber });
const scoreSearchSchema = z.object({
   comment: isNumber.optional().catch(undefined),
   time: isNumber.pipe(z.number().nonnegative()).optional().catch(undefined)
});

const getScorePageData = createServerFn({ method: 'GET' })
   .validator((scoreId: number) => scoreId)
   .handler(async ({ data: scoreId }) => {
      const relatedPromise = optionalApiData(publicApi.score.scoreControllerGetRelatedScores({ id: scoreId }));
      const detail = await pageApiData(api.score.scoreControllerGetScore({ id: scoreId, includeScoreStats: 'false' }));
      if (!detail.ok) return detail;

      const [related, player] = await Promise.all([
         relatedPromise,
         optionalApiData(publicApi.player.playerControllerGetPlayerBasic({ id: toInt64PathParam(detail.data.score.player.id) }))
      ]);
      return pageDataOk({ detail: detail.data, related, player });
   });

export const Route = createFileRoute('/score/$scoreId')({
   params: {
      parse: (params) => requestOrNotFound(scoreParamsSchema.safeParse(params)),
      stringify: (params) => ({ scoreId: String(params.scoreId) })
   },
   validateSearch: (search) => scoreSearchSchema.parse(search),
   loader: ({ params }) => getScorePageData({ data: params.scoreId }),
   head: ({ loaderData }) => {
      if (!loaderData?.ok) return buildSeoHead({ title: 'Score' });

      const { score, leaderboard } = loaderData.data.detail;
      return buildSeoHead({
         title: `${score.player.name} on ${leaderboard.map.songName}`,
         description: [
            getDifficultyLabel(leaderboard.difficulty.difficulty),
            `#${score.rank}`,
            ...(leaderboard.maxScore > 0 ? [formatAccuracy(score.accuracy * 100)] : [])
         ].join(' · '),
         path: `/score/${score.id}`,
         image: getScoreCardImageUrl(score.id),
         imageAlt: `${score.player.name}'s score on ${leaderboard.map.songName}`,
         twitterCard: 'summary_large_image'
      });
   },
   component: ScoreRoute
});

function ScoreRoute() {
   const result = Route.useLoaderData();
   const { comment, time } = Route.useSearch();
   if (!result.ok) return <PageError status={result.status} />;

   const { score, leaderboard } = result.data.detail;

   return (
      <div className="relative flex-1">
         <SetPageBackground src={leaderboard.map.coverUrl} />
         <div className="relative z-10">
            <PlayerLivePresenceProvider>
               <ReplayPlayerProvider scoreId={score.id} hasReplay={score.hasReplay}>
                  <ScoreWatch {...result.data} commentId={comment} startTime={time} />
               </ReplayPlayerProvider>
            </PlayerLivePresenceProvider>
         </div>
      </div>
   );
}
