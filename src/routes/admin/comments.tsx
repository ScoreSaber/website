import { createFileRoute } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { getCommentReports } from '@/modules/admin/actions/moderation';
import { CommentReport } from '@/modules/admin/comment-report';
import { MODERATION_PAGE_SIZE, moderationSearchSchema, ModerationTable, ReportStatusFilter } from '@/modules/admin/moderation-table';
import { PageError } from '@/shared/components/error/page-error';

export const Route = createFileRoute('/admin/comments')({
   validateSearch: moderationSearchSchema,
   loaderDeps: ({ search }) => search,
   loader: ({ deps: { page, status } }) => getCommentReports({ data: { page, status, limit: MODERATION_PAGE_SIZE } }),
   component: AdminCommentsRoute
});

function AdminCommentsRoute() {
   const t = useTranslations('admin');
   const search = Route.useSearch();
   const result = Route.useLoaderData();
   if (!result.ok) return <PageError status={result.status} />;
   const { data, metadata } = result.data;
   const handled = search.status === 'handled';

   return (
      <ModerationTable
         to="/admin/comments"
         title={t('comments.title')}
         columns={[
            t('moderation.player'),
            t('comments.comment'),
            t('moderation.reports'),
            t('moderation.reported'),
            t(handled ? 'moderation.outcome' : 'moderation.actions')
         ]}
         search={search}
         filter={<ReportStatusFilter to="/admin/comments" status={search.status} />}
         totalItems={metadata.totalItems}
         emptyLabel={t(handled ? 'comments.noneHandled' : 'comments.noneOpen')}
      >
         {data.map((item) => (
            <CommentReport key={item.comment.id} item={item} handled={handled} />
         ))}
      </ModerationTable>
   );
}
