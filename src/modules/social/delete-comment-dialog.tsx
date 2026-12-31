'use client';

import { useTranslations } from 'use-intl';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { deleteComment } from '@/modules/social/actions';
import { useRefreshSocial } from '@/modules/social/queries';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';

interface DeleteCommentDialogProps {
   commentId: number;
   open: boolean;
   onOpenChangeAction: (open: boolean) => void;
}

export function DeleteCommentDialog({ commentId, open, onOpenChangeAction }: DeleteCommentDialogProps) {
   const t = useTranslations();
   const action = useActionMutation();
   const refreshSocial = useRefreshSocial();

   function handleDeleted() {
      onOpenChangeAction(false);
      void refreshSocial();
   }

   return (
      <ConfirmDialog
         open={open}
         onOpenChangeAction={onOpenChangeAction}
         title={t('comments.deleteComment')}
         description={t('comments.deleteCommentDesc')}
         confirmLabel={t('common.delete')}
         pending={action.isPending}
         variant="destructive"
         onConfirmAction={() =>
            action.run(() => deleteComment({ data: commentId }), t('comments.commentDeleted'), t('comments.failedToDeleteComment'), handleDeleted)
         }
      />
   );
}
