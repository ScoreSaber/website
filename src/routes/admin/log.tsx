import { createFileRoute } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { getModerationEvents, getRestrictedPlayers } from '@/modules/admin/actions/moderation';
import { ModerationEvent } from '@/modules/admin/moderation-event';
import { LogFilter, MODERATION_PAGE_SIZE, moderationLogSearchSchema, ModerationTable } from '@/modules/admin/moderation-table';
import { PageError } from '@/shared/components/error/page-error';

export const Route = createFileRoute('/admin/log')({
   validateSearch: moderationLogSearchSchema,
   loaderDeps: ({ search }) => search,
   loader: ({ deps: { page, show } }) =>
      show
         ? getRestrictedPlayers({ data: { page, limit: MODERATION_PAGE_SIZE, restriction: show } })
         : getModerationEvents({ data: { page, limit: MODERATION_PAGE_SIZE } }),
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
         filter={<LogFilter show={search.show} />}
         totalItems={metadata.totalItems}
         emptyLabel={t(search.show ? `log.none.${search.show}` : 'log.empty')}
      >
         {data.map((item) =>
            'event' in item ? (
               <ModerationEvent key={item.player.id} player={item.player} action={search.show ?? 'banned'} event={item.event} />
            ) : (
               <ModerationEvent key={item.id} player={item.player} action={item.action} event={item} />
            )
         )}
      </ModerationTable>
   );
}
