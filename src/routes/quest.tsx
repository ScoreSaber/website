import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { Result } from 'better-result';

import { fetchQuestRelease } from '@/modules/quest/lib/releases';
import { QuestDownloadPage } from '@/modules/quest/quest-download-page';
import { buildSeoHead } from '@/shared/seo/metadata';
import { SetPageBackground } from '@/shell/background/page-background-provider';

const getQuestRelease = createServerFn({ method: 'GET' }).handler(async () => Result.unwrapOr(await fetchQuestRelease(), null));

export const Route = createFileRoute('/quest')({
   loader: () => getQuestRelease(),
   head: () =>
      buildSeoHead({
         title: 'ScoreSaber for Quest',
         description: 'Download the ScoreSaber mod for Beat Saber on Quest Standalone',
         path: '/quest'
      }),
   component: QuestRoute
});

function QuestRoute() {
   const release = Route.useLoaderData();

   return (
      <div className="relative flex-1 overflow-hidden">
         <SetPageBackground src="/images/banner.jpg" />
         <div className="app-container relative z-10 flex min-h-[calc(100dvh-4rem)] items-center justify-center p-4 md:p-8">
            <QuestDownloadPage release={release} />
         </div>
      </div>
   );
}
