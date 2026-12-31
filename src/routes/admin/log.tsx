import { createFileRoute } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { getModerationEvents } from '@/modules/admin/actions/moderation';
import { ModerationEvent } from '@/modules/admin/moderation-event';
import { MODERATION_PAGE_SIZE, moderationSearchSchema, ModerationTable } from '@/modules/admin/moderation-table';
import { PageError } from '@/shared/components/error/page-error';

export const Route = createFileRoute('/admin/log')({
   validateSearch: moderationSearchSchema.pick({ page: true }),
   loaderDeps: ({ search }) => search,
   loader: ({ deps: { page } }) => getModerationEvents({ data: { page, limit: MODERATION_PAGE_SIZE } }),
   component: AdminLogRoute
});

function AdminLogRoute() {
   const t = useTranslations('admin');
   const search = Route.useSearch();
   const result = Route.useLoaderData();
   if (!result.ok) return <PageError status={result.status} />;
   const { data, metadata } = result.data;

   return (
      <ModerationTable
         to="/admin/log"
         title={t('log.title')}
         columns={[t('moderation.player'), t('log.action'), t('log.reason'), t('log.by'), t('log.date')]}
         search={search}
         totalItems={metadata.totalItems}
         emptyLabel={t('log.empty')}
      >
         {data.map((event) => (
            <ModerationEvent key={event.id} event={event} />
         ))}
      </ModerationTable>
   );
}
