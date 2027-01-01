'use client';

import { useEffect, useRef, useState } from 'react';

import { ChevronDown, Loader2 } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { useAuth } from '@/modules/auth';
import { LiveAvatar } from '@/modules/player/shared/live-avatar';
import { createComment, editComment, setCommentLike } from '@/modules/social/actions';
import { CommentComposer } from '@/modules/social/comment-composer';
import { CommentContent } from '@/modules/social/comment-content';
import { CommentMenu } from '@/modules/social/comment-menu';
import { LikeButton } from '@/modules/social/like-button';
import { mentionsToText } from '@/modules/social/mentions';
import { PlayerName } from '@/modules/social/player-name';
import { useComments } from '@/modules/social/queries';
import type { CommentControllerGetCommentsDataItem } from '@/shared/api/generated/ApiParams';
import { Time } from '@/shared/components/time';
import { cn } from '@/shared/format/helpers';

type SocialComment = CommentControllerGetCommentsDataItem;

interface CommentThreadProps {
   comment: SocialComment;
   pinnedReply?: SocialComment | null;
   highlightPinned?: boolean;
}

export function CommentThread({ comment, pinnedReply, highlightPinned = false }: CommentThreadProps) {
   const t = useTranslations('comments');
   const [showReplies, setShowReplies] = useState(false);
   const hasOtherReplies = comment.replyCount > (pinnedReply ? 1 : 0);

   return (
      <div className="flex flex-col gap-2">
         <CommentItem comment={comment} highlighted={highlightPinned && !pinnedReply} onRepliedAction={() => setShowReplies(true)} />
         {hasOtherReplies && (
            <div className="ml-11 flex flex-col gap-3">
               <Button
                  type="button"
                  variant="link"
                  size="xs"
                  className="w-fit cursor-pointer"
                  aria-expanded={showReplies}
                  onClick={() => setShowReplies(!showReplies)}
               >
                  <ChevronDown className={cn('transition-transform', showReplies && 'rotate-180')} />
                  {t('replyCount', { count: comment.replyCount })}
               </Button>
               {showReplies && <CommentReplies parentId={comment.id} excludeId={pinnedReply?.id} />}
            </div>
         )}
         {pinnedReply && (
            <div className="mt-1 ml-11">
               <CommentItem comment={pinnedReply} compact highlighted={highlightPinned} />
            </div>
         )}
      </div>
   );
}

function CommentReplies({ parentId, excludeId }: { parentId: number; excludeId?: number }) {
   const t = useTranslations('comments');
   const { data, isPending, hasNextPage, isFetchingNextPage, fetchNextPage } = useComments({ parentId });

   if (isPending) return <Loader2 className="text-muted-foreground/40 size-4 animate-spin" />;

   return (
      <>
         {data?.comments
            .filter((reply) => reply.id !== excludeId)
            .map((reply) => (
               <CommentItem key={reply.id} comment={reply} compact />
            ))}
         {hasNextPage && (
            <Button
               type="button"
               variant="link"
               size="xs"
               className="w-fit cursor-pointer"
               disabled={isFetchingNextPage}
               onClick={() => fetchNextPage()}
            >
               {t('showMoreReplies')}
            </Button>
         )}
      </>
   );
}

export function CommentItem({
   comment,
   compact = false,
   highlighted = false,
   onRepliedAction
}: {
   comment: SocialComment;
   compact?: boolean;
   highlighted?: boolean;
   onRepliedAction?: () => void;
}) {
   const t = useTranslations();
   const { user } = useAuth();
   const rootRef = useRef<HTMLDivElement>(null);
   const [mode, setMode] = useState<'view' | 'edit' | 'reply'>('view');

   useEffect(() => {
      if (highlighted) rootRef.current?.scrollIntoView({ block: 'center' });
   }, [highlighted]);

   return (
      <div ref={rootRef} className={cn('group/comment flex gap-3', highlighted && 'bg-primary/5 ring-primary/30 -mx-2 rounded-lg p-2 ring-1')}>
         <LiveAvatar player={comment.player} size={compact ? 24 : 32} />
         <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-2 text-sm">
               <PlayerName player={comment.player} className="min-w-0 truncate" />
               <Time date={comment.createdAt} short className="text-muted-foreground shrink-0 text-xs" />
               {comment.edited && <span className="text-muted-foreground shrink-0 text-xs">{t('comments.edited')}</span>}
            </div>

            {mode === 'edit' ? (
               <div className="mt-1.5">
                  <CommentComposer
                     placeholder={t('comments.addComment')}
                     submitLabel={t('common.save')}
                     initialText={mentionsToText(comment.content, comment.mentions)}
                     initialMentions={comment.mentions}
                     autoFocus
                     onSubmitAction={(content) => editComment({ data: { id: comment.id, content } })}
                     onCloseAction={() => setMode('view')}
                  />
               </div>
            ) : (
               <CommentContent comment={comment} className="mt-0.5" />
            )}

            {mode !== 'edit' && (
               <div className="mt-1 -ml-1.5 flex items-center gap-1">
                  <LikeButton
                     variant="muted"
                     size="xs"
                     liked={comment.liked}
                     count={comment.likeCount}
                     onToggleAction={(liked) => setCommentLike({ data: { id: comment.id, liked } })}
                  />
                  {user && (
                     <Button type="button" variant="muted" size="xs" className="cursor-pointer" onClick={() => setMode('reply')}>
                        {t('comments.reply')}
                     </Button>
                  )}
                  <div className="opacity-0 transition-opacity group-hover/comment:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100 pointer-coarse:opacity-100">
                     <CommentMenu comment={comment} onEditAction={() => setMode('edit')} />
                  </div>
               </div>
            )}

            {mode === 'reply' && (
               <div className="mt-2">
                  <CommentComposer
                     placeholder={t('comments.addReply')}
                     submitLabel={t('comments.reply')}
                     initialText={compact ? `@${comment.player.name} ` : ''}
                     initialMentions={compact ? [comment.player] : []}
                     autoFocus
                     onSubmitAction={async (content) => {
                        const result = await createComment({ data: { parentId: comment.id, content } });
                        if (result.ok) onRepliedAction?.();
                        return result;
                     }}
                     onCloseAction={() => setMode('view')}
                  />
               </div>
            )}
         </div>
      </div>
   );
}
