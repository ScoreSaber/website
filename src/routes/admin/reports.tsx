import { createFileRoute } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { getPlayerReports } from '@/modules/admin/actions/moderation';
import { MODERATION_PAGE_SIZE, moderationSearchSchema, ModerationTable, ReportStatusFilter } from '@/modules/admin/moderation-table';
import { PlayerReport } from '@/modules/admin/player-report';
import { PageError } from '@/shared/components/error/page-error';

export const Route = createFileRoute('/admin/reports')({
   validateSearch: moderationSearchSchema,
   loaderDeps: ({ search }) => search,
   loader: ({ deps: { page, status } }) => getPlayerReports({ data: { page, status, limit: MODERATION_PAGE_SIZE } }),
   component: AdminReportsRoute
});

function AdminReportsRoute() {
   const t = useTranslations('admin');
   const search = Route.useSearch();
   const result = Route.useLoaderData();
   if (!result.ok) return <PageError status={result.status} />;
   const { data, metadata } = result.data;
   const handled = search.status === 'handled';

   return (
      <ModerationTable
         to="/admin/reports"
         title={t('reports.title')}
         columns={[
            t('moderation.player'),
            t('moderation.reports'),
            t('moderation.reported'),
            t(handled ? 'moderation.handledBy' : 'moderation.actions')
         ]}
         search={search}
         filter={<ReportStatusFilter to="/admin/reports" status={search.status} />}
         totalItems={metadata.totalItems}
         emptyLabel={t(handled ? 'reports.noneHandled' : 'reports.noneOpen')}
      >
         {data.map((item) => (
            <PlayerReport key={item.player.id} item={item} handled={handled} />
         ))}
      </ModerationTable>
   );
}
