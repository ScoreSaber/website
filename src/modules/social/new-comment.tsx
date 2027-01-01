'use client';

import { useTranslations } from 'use-intl';

import { useAuth } from '@/modules/auth';
import { PlayerAvatar } from '@/modules/player/shared/player-avatar';
import { createComment } from '@/modules/social/actions';
import { CommentComposer } from '@/modules/social/comment-composer';
import type { CommentTarget } from '@/modules/social/queries';

export function NewComment({ target }: { target: CommentTarget }) {
   const t = useTranslations('comments');
   const { user } = useAuth();
   if (!user) return null;

   return (
      <div className="flex gap-3">
         <PlayerAvatar src={user.avatar} version={user.avatarVersion} alt={user.name} width={32} height={32} />
         <CommentComposer
            placeholder={t('addComment')}
            submitLabel={t('post')}
            onSubmitAction={(content) => createComment({ data: { ...target, content } })}
         />
      </div>
   );
}
