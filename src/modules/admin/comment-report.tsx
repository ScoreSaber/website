'use client';

import { useState } from 'react';

import { Link } from '@tanstack/react-router';
import { Check, Trash2 } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { resolveCommentReports } from '@/modules/admin/actions/moderation';
import { PlayerCell, ReportsCell } from '@/modules/admin/moderation-table';
import { CommentContent } from '@/modules/social/comment-content';
import { DeleteCommentDialog } from '@/modules/social/delete-comment-dialog';
import { getCommentTarget } from '@/modules/social/feed-target';
import { PlayerName } from '@/modules/social/player-name';
import { useRefreshSocial } from '@/modules/social/queries';
import type { ModerationControllerGetCommentReportsDataItem } from '@/shared/api/generated/ApiParams';
import { Time } from '@/shared/components/time';

export function CommentReport({ item, handled }: { item: ModerationControllerGetCommentReportsDataItem; handled: boolean }) {
   const t = useTranslations();
   const { comment, mapId, songName, deleted, handledBy, reports } = item;

   return (
      <TableRow>
         <PlayerCell player={comment.player} />
         <TableCell className="min-w-44 whitespace-normal">
            <CommentContent comment={comment} className="max-w-md" />
            {deleted ? (
               <p className="text-muted-foreground text-xs">{songName}</p>
            ) : (
               <Link {...getCommentTarget(comment, mapId)} className="text-muted-foreground hover:text-foreground text-xs transition-colors">
                  {songName}
               </Link>
            )}
         </TableCell>
         <ReportsCell reports={reports.map((report) => ({ ...report, reason: t(`comments.reportReasons.${report.reason}`) }))} />
         <TableCell variant="muted">
            <Time date={reports[0].createdAt} short />
         </TableCell>
         {handled ? (
            <TableCell variant="muted">
               <CommentOutcome deleted={deleted} handledBy={handledBy} />
            </TableCell>
         ) : (
            <TableCell className="w-0">
               <CommentReportActions commentId={comment.id} />
            </TableCell>
         )}
      </TableRow>
   );
}

function CommentOutcome({ deleted, handledBy }: Pick<ModerationControllerGetCommentReportsDataItem, 'deleted' | 'handledBy'>) {
   const t = useTranslations('admin.comments');
   if (!handledBy) return t(deleted ? 'deleted' : 'kept');

   return t.rich(deleted ? 'deletedBy' : 'keptBy', { player: () => <PlayerName player={handledBy} className="max-w-36 font-normal" /> });
}

function CommentReportActions({ commentId }: { commentId: number }) {
   const t = useTranslations();
   const refreshSocial = useRefreshSocial();
   const action = useActionMutation();
   const [confirming, setConfirming] = useState(false);

   return (
      <div className="-my-1 flex justify-end gap-1">
         <Button
            size="sm"
            variant="ghost"
            disabled={action.isPending}
            onClick={() =>
               action.run(
                  () => resolveCommentReports({ data: commentId }),
                  t('admin.moderation.reportsClosed'),
                  t('admin.moderation.failedToClose'),
                  () => void refreshSocial()
               )
            }
         >
            <Check />
            {t('admin.comments.keep')}
         </Button>
         <Button size="sm" variant="destructive-ghost" disabled={action.isPending} onClick={() => setConfirming(true)}>
            <Trash2 />
            {t('common.delete')}
         </Button>
         <DeleteCommentDialog commentId={commentId} open={confirming} onOpenChangeAction={setConfirming} />
      </div>
   );
}
