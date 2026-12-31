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

   const isReply = 'parentId' in target;
   const avatarSize = isReply ? 24 : 32;

   return (
      <div className="flex gap-3">
         <PlayerAvatar src={user.avatar} version={user.avatarVersion} alt={user.name} width={avatarSize} height={avatarSize} />
         <CommentComposer
            placeholder={t(isReply ? 'addReply' : 'addComment')}
            submitLabel={t(isReply ? 'reply' : 'post')}
            onSubmitAction={(content) => createComment({ data: { ...target, content } })}
         />
      </div>
   );
}
