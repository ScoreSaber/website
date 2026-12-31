import { createFileRoute, redirect } from '@tanstack/react-router';

import { getAdminTabs } from '@/modules/admin/admin-tabs';

export const Route = createFileRoute('/admin/')({
   loader: ({ context }) => {
      const [tab] = getAdminTabs(context.permissions);
      if (tab) throw redirect({ to: tab.to });
   }
});
