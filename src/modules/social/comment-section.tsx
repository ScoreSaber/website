'use client';

import { useState } from 'react';

import { getRouteApi, useLocation } from '@tanstack/react-router';
import { Loader2, MessageSquare } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { useAuth } from '@/modules/auth';
import { CommentItem, CommentThread } from '@/modules/social/comment-item';
import { NewComment } from '@/modules/social/new-comment';
import { useComments, useCommentThread, type CommentTarget } from '@/modules/social/queries';
import { COMMENT_CONTROLLER_GET_COMMENTS_SORT, type CommentControllerGetCommentsSort } from '@/shared/api/generated/ApiParams';
import { cn, formatNumber } from '@/shared/format/helpers';

const loginRoute = getRouteApi('/login');

interface CommentSectionProps {
   target: CommentTarget;
   highlightId?: number;
   className?: string;
}

export function CommentSection({ target, highlightId, className }: CommentSectionProps) {
   const t = useTranslations('comments');
   const { isSignedOut } = useAuth();
   const href = useLocation({ select: (location) => location.href });
   const [sort, setSort] = useState<CommentControllerGetCommentsSort>('top');
   const { data, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useComments(target, sort);
   const { data: highlighted } = useCommentThread(highlightId);
   const total = data?.total ?? 0;
   const comments = data?.comments.filter((comment) => comment.id !== highlighted?.comment.id) ?? [];

   return (
      <section id="comments" className={cn('flex scroll-mt-20 flex-col gap-4', className)}>
         <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold">{t('title', { count: total, formatted: formatNumber(total) })}</h2>
            {total > 1 && (
               <Tabs value={sort} onValueChange={setSort} className="ml-auto">
                  <TabsList variant="segmented">
                     {COMMENT_CONTROLLER_GET_COMMENTS_SORT.map((option) => (
                        <TabsTrigger key={option} value={option}>
                           {t(`sort.${option}`)}
                        </TabsTrigger>
                     ))}
                  </TabsList>
               </Tabs>
            )}
         </div>

         <NewComment target={target} />
         {isSignedOut && (
            <Button
               render={<loginRoute.Link search={{ redirectTo: href }} />}
               nativeButton={false}
               variant="outline"
               size="sm"
               className="w-full cursor-pointer"
            >
               {t('signIn')}
            </Button>
         )}

         {highlighted && (
            <div className="flex flex-col gap-3">
               <CommentThread comment={highlighted.comment} highlightId={highlighted.reply ? undefined : highlightId} />
               {highlighted.reply && (
                  <div className="ml-11">
                     <CommentItem comment={highlighted.reply} compact highlighted />
                  </div>
               )}
            </div>
         )}

         {isPending ? (
            <Loader2 className="text-muted-foreground/40 mx-auto my-6 size-5 animate-spin" />
         ) : isError ? (
            <p className="text-destructive py-6 text-center text-sm">{t('failedToLoad')}</p>
         ) : (
            comments.map((comment) => <CommentThread key={comment.id} comment={comment} />)
         )}

         {data && total === 0 && (
            <div className="text-muted-foreground flex flex-col items-center gap-2 py-8 text-center">
               <MessageSquare className="size-6 opacity-30" />
               <p className="text-sm">{t('empty')}</p>
            </div>
         )}
         {hasNextPage && (
            <Button
               type="button"
               variant="secondary"
               size="sm"
               className="mx-auto cursor-pointer"
               disabled={isFetchingNextPage}
               onClick={() => fetchNextPage()}
            >
               {t('showMore')}
            </Button>
         )}
      </section>
   );
}
