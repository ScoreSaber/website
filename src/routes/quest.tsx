import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { Result } from 'better-result';
import { z } from 'zod';

import { clampQuestStep, QuestWizard } from '@/modules/quest/components/quest-wizard';
import { fetchQuestReleases, type QuestRelease } from '@/modules/quest/lib/releases';
import { buildSeoHead } from '@/shared/seo/metadata';
import { SetPageBackground } from '@/shell/background/page-background-provider';

type QuestReleasesState = { releases: QuestRelease[]; loadError: string | null };

const questStepSchema = z
   .preprocess((val) => (val == null || val === '' ? 1 : val), z.coerce.number().int())
   .catch(1)
   .transform(clampQuestStep);

const questSearchSchema = z.object({
   step: questStepSchema.optional()
});

const getQuestPageData = createServerFn({ method: 'GET' }).handler(async () => {
   const result = await fetchQuestReleases();

   return Result.match(result, {
      ok: (value): QuestReleasesState => ({ releases: value, loadError: null }),
      err: (error): QuestReleasesState => ({ releases: [], loadError: error.message })
   });
});

export const Route = createFileRoute('/quest')({
   validateSearch: (search) => questSearchSchema.parse(search),
   loaderDeps: ({ search }) => search,
   loader: () => getQuestPageData(),
   head: () =>
      buildSeoHead({
         title: 'Quest Installer',
         description: 'Install and update the ScoreSaber Quest mod for Beat Saber',
         path: '/quest'
      }),
   component: QuestRoute
});

function QuestRoute() {
   const searchParams = Route.useSearch();
   const data = Route.useLoaderData();

   return (
      <div className="relative flex-1 overflow-hidden">
         <SetPageBackground src="/images/banner.jpg" />
         <div className="app-container relative z-10 p-4 md:p-8">
            <QuestWizard step={searchParams.step ?? 1} releases={data.releases} loadError={data.loadError} />
         </div>
      </div>
   );
}
