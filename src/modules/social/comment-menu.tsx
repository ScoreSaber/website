'use client';

import { useState } from 'react';

import { EllipsisVertical, Flag, Pencil, Trash2, UserX } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { useAuth } from '@/modules/auth';
import { usePlayerBlock } from '@/modules/player/operations/member/use-player-block';
import { reportComment, type CommentReportReason } from '@/modules/social/actions';
import { DeleteCommentDialog } from '@/modules/social/delete-comment-dialog';
import type { CommentControllerGetCommentsDataItem } from '@/shared/api/generated/ApiParams';
import { ReportDialog } from '@/shared/components/report-dialog';

const reportReasons: CommentReportReason[] = ['SPAM', 'HARASSMENT', 'INAPPROPRIATE', 'OTHER'];

export function CommentMenu({ comment, onEditAction }: { comment: CommentControllerGetCommentsDataItem; onEditAction?: () => void }) {
   const t = useTranslations();
   const { user } = useAuth();
   const action = useActionMutation();
   const { block } = usePlayerBlock();
   const [dialog, setDialog] = useState<'delete' | 'report' | null>(null);
   const isOther = user !== null && user.id !== comment.player.id;
   if (!comment.canDelete && !isOther) return null;

   return (
      <>
         <DropdownMenu>
            <DropdownMenuTrigger
               render={<Button type="button" variant="muted" size="icon-xs" aria-label={t('common.actions')} className="cursor-pointer" />}
            >
               <EllipsisVertical />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
               {comment.canEdit && onEditAction && (
                  <DropdownMenuItem onClick={onEditAction}>
                     <Pencil />
                     {t('common.edit')}
                  </DropdownMenuItem>
               )}
               {isOther && (
                  <>
                     <DropdownMenuItem onClick={() => setDialog('report')}>
                        <Flag />
                        {t('comments.report')}
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => block(comment.player.id)}>
                        <UserX />
                        {t('player.block')}
                     </DropdownMenuItem>
                  </>
               )}
               {comment.canDelete && (
                  <DropdownMenuItem variant="destructive" onClick={() => setDialog('delete')}>
                     <Trash2 />
                     {t('common.delete')}
                  </DropdownMenuItem>
               )}
            </DropdownMenuContent>
         </DropdownMenu>
         <DeleteCommentDialog commentId={comment.id} open={dialog === 'delete'} onOpenChangeAction={(open) => setDialog(open ? 'delete' : null)} />
         <ReportDialog
            open={dialog === 'report'}
            onOpenChangeAction={(open) => setDialog(open ? 'report' : null)}
            title={t('comments.reportTitle')}
            description={t('comments.reportDescription')}
            reasons={reportReasons.map((value) => ({ value, label: t(`comments.reportReasons.${value}`) }))}
            action={action}
            onReportAction={(reason, details) => reportComment({ data: { id: comment.id, reason, details } })}
         />
      </>
   );
}
