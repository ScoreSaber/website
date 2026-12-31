import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { Spectate } from '@/modules/live/spectate/spectate';
import { PlayerLivePresenceProvider } from '@/modules/player/profile/player-live-presence-indicator';
import { publicApi } from '@/shared/api/server-api';
import { PageError } from '@/shared/components/error/page-error';
import { pageApiData } from '@/shared/result/api';
import { buildSeoHead } from '@/shared/seo/metadata';
import { isPlayerId, requestOrNotFound, toInt64PathParam } from '@/shared/url-state/params';
import { SetPageBackground } from '@/shell/background/page-background-provider';

const spectateParamsSchema = z.object({ playerId: z.string().refine((value) => isPlayerId.safeParse(value).success) });

const getSpectatePageData = createServerFn({ method: 'GET' })
   .validator((playerId: string) => playerId)
   .handler(({ data }) => pageApiData(publicApi.player.playerControllerGetPlayerBasic({ id: toInt64PathParam(data) })));

export const Route = createFileRoute('/spectate/$playerId')({
   params: { parse: (params) => requestOrNotFound(spectateParamsSchema.safeParse(params)) },
   loader: ({ params }) => getSpectatePageData({ data: params.playerId }),
   head: ({ loaderData, params }) => {
      if (!loaderData?.ok) return buildSeoHead({ title: 'Spectate' });

      const player = loaderData.data;
      return buildSeoHead({
         title: `Watch ${player.name} live`,
         description: `Spectate ${player.name} playing Beat Saber`,
         path: `/spectate/${params.playerId}`,
         image: player.avatar,
         imageAlt: player.name
      });
   },
   component: SpectateRoute
});

function SpectateRoute() {
   const result = Route.useLoaderData();
   if (!result.ok) return <PageError status={result.status} />;

   return (
      <div className="relative flex-1">
         <SetPageBackground src={result.data.avatar} />
         <div className="relative z-10">
            <PlayerLivePresenceProvider>
               <Spectate key={result.data.id} player={result.data} />
            </PlayerLivePresenceProvider>
         </div>
      </div>
   );
}
