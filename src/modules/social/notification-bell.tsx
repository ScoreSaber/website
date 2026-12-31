'use client';

import { useState, type ComponentProps } from 'react';

import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { Bell, Loader2 } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';

import { useAuth } from '@/modules/auth';
import { groupLikes } from '@/modules/social/group-likes';
import { HideReports } from '@/modules/social/hide-reports';
import { NotificationItem } from '@/modules/social/notification-item';
import { useFeedStatus, useMarkFeedSeen } from '@/modules/social/queries';
import { api } from '@/shared/api/ApiInstance';
import { queryApiData } from '@/shared/result/api';

const feedRoute = getRouteApi('/feed');

export function NotificationBell({ side, align }: Pick<ComponentProps<typeof PopoverContent>, 'side' | 'align'>) {
   const t = useTranslations('feed.notifications');
   const { user } = useAuth();
   const { mutate: markSeen } = useMarkFeedSeen();
   const [open, setOpen] = useState(false);
   const [unreadSince, setUnreadSince] = useState<string | null>(null);
   const { data: status } = useFeedStatus();
   const { data, isPending, isError } = useQuery({
      queryKey: ['feed', 'notifications'],
      queryFn: () => queryApiData(api.feed.feedControllerGetFeed({ scope: 'you', limit: 15 })),
      enabled: open,
      staleTime: 0
   });
   if (!user) return null;

   const count = status?.unreadCount ?? 0;

   function handleOpenChange(next: boolean) {
      setOpen(next);
      if (!next) return;

      setUnreadSince(count > 0 && status ? status.seenAt : null);
      if (count > 0) markSeen();
   }

   return (
      <Popover open={open} onOpenChange={handleOpenChange}>
         <PopoverTrigger
            render={
               <Button variant="muted" size="icon-sm" pill className="relative cursor-default" aria-label={t('label', { count })}>
                  <Bell data-icon />
                  {count > 0 && (
                     <span className="bg-primary text-primary-foreground text-3xs absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 leading-none font-bold tabular-nums">
                        {count > 99 ? '99+' : count}
                     </span>
                  )}
               </Button>
            }
         />
         <PopoverContent
            side={side}
            align={align}
            size="flush"
            collisionPadding={12}
            className="flex max-h-[min(32rem,80dvh)] w-88 max-w-[calc(100vw-1.5rem)] flex-col"
         >
            <div className="flex items-center justify-between border-b px-4 py-3 text-sm">
               <PopoverTitle>{t('title')}</PopoverTitle>
               <feedRoute.Link
                  search={{ scope: 'you' }}
                  onClick={() => setOpen(false)}
                  className="text-muted-foreground hover:text-foreground text-xs transition-colors"
               >
                  {t('seeAll')}
               </feedRoute.Link>
            </div>
            <HideReports />
            <div className="min-h-0 overflow-y-auto">
               {isPending ? (
                  <Loader2 className="text-muted-foreground/40 mx-auto my-8 size-5 animate-spin" />
               ) : isError || data.data.length === 0 ? (
                  <p className="text-muted-foreground px-4 py-8 text-center text-sm">{isError ? t('failedToLoad') : t('empty')}</p>
               ) : (
                  groupLikes(data.data).map((item) => (
                     <NotificationItem
                        key={item.id}
                        item={item}
                        unread={unreadSince !== null && item.createdAt > unreadSince}
                        onNavigateAction={() => setOpen(false)}
                     />
                  ))
               )}
            </div>
         </PopoverContent>
      </Popover>
   );
}
