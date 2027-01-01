import { createFileRoute } from '@tanstack/react-router';

import { BlockedSection } from '@/modules/settings/sections/blocked-section';
import { SettingsShell } from '@/modules/settings/settings-shell';
import { buildNoindexHead } from '@/shared/seo/metadata';
import { SetPageBackground } from '@/shell/background/page-background-provider';

export const Route = createFileRoute('/settings/blocked')({
   head: () => buildNoindexHead('Blocked Players', 'Manage the players you have blocked', '/settings/blocked'),
   component: SettingsBlockedRoute
});

function SettingsBlockedRoute() {
   return (
      <>
         <SetPageBackground src="/images/banner.jpg" />
         <SettingsShell activeTab="blocked">
            <BlockedSection />
         </SettingsShell>
      </>
   );
}
