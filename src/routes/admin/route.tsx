import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';

import { AdminShell } from '@/modules/admin/admin-shell';
import { getCurrentSession } from '@/modules/auth/actions/member';
import { buildNoindexHead } from '@/shared/seo/metadata';

export const Route = createFileRoute('/admin')({
   beforeLoad: async ({ location }) => {
      const user = await getCurrentSession();
      if (!user) throw redirect({ to: '/login', search: { redirectTo: location.href } });
      return { permissions: user.permissions };
   },
   head: () => buildNoindexHead('Administration', 'ScoreSaber administration', '/admin'),
   component: AdminRoute
});

function AdminRoute() {
   const { permissions } = Route.useRouteContext();

   return (
      <AdminShell permissions={permissions}>
         <Outlet />
      </AdminShell>
   );
}
