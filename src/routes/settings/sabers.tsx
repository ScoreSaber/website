import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import { SabersSection } from '@/modules/settings/sections/sabers-section';
import { SettingsShell } from '@/modules/settings/settings-shell';
import { api } from '@/shared/api/server-api';
import { optionalApi } from '@/shared/result/api';
import { buildNoindexHead } from '@/shared/seo/metadata';
import { SetPageBackground } from '@/shell/background/page-background-provider';

const getSaberSettingsData = createServerFn({ method: 'GET' }).handler(async () => {
   const sabers = await optionalApi(api.sabers.saberControllerListSabers({ cache: 'no-store' }).then((r) => r.data.sabers));

   return { sabers };
});

export const Route = createFileRoute('/settings/sabers')({
   loader: () => getSaberSettingsData(),
   head: () => buildNoindexHead('Saber Settings', 'Manage the custom sabers on your ScoreSaber replays', '/settings/sabers'),
   component: SettingsSabersRoute
});

function SettingsSabersRoute() {
   const data = Route.useLoaderData();

   return (
      <>
         <SetPageBackground src="/images/banner.jpg" />
         <SettingsShell activeTab="sabers">
            <SabersSection sabers={data.sabers} />
         </SettingsShell>
      </>
   );
}
