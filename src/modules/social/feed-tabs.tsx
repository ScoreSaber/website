'use client';

import { Link, useSearch } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { useAuth } from '@/modules/auth';
import type { FeedControllerGetFeedScope } from '@/shared/api/generated/ApiParams';
import { cn } from '@/shared/format/helpers';

type FeedTab = 'live' | FeedControllerGetFeedScope;

export const FEED_TABS: readonly [FeedTab, ...FeedTab[]] = ['live', 'everyone', 'following', 'you'];
const PUBLIC_FEED_TABS: readonly FeedTab[] = ['live', 'everyone'];

export function useFeedTab() {
   const { isSignedOut } = useAuth();
   const search = useSearch({ from: '/feed', shouldThrow: false });
   if (!search) return null;
   if (isSignedOut) return search.scope === 'live' ? 'live' : 'everyone';
   return search.scope ?? 'everyone';
}

export function FeedTabs({ layout }: { layout: 'bar' | 'header' }) {
   const t = useTranslations('feed.scope');
   const { isSignedOut } = useAuth();
   const active = useFeedTab();
   const tabs = isSignedOut ? PUBLIC_FEED_TABS : FEED_TABS;

   return (
      <nav
         className={cn(
            'flex min-w-0 flex-1',
            layout === 'header' && 'pointer-events-none justify-center gap-4 *:pointer-events-auto scrollbar-none overflow-x-auto px-2'
         )}
      >
         {tabs.map((tab) => (
            <Link
               key={tab}
               to="/feed"
               search={{ scope: tab }}
               aria-current={tab === active ? 'page' : undefined}
               className={cn(
                  'relative flex justify-center py-3.5 text-sm whitespace-nowrap transition-colors',
                  layout === 'bar' && 'hover:bg-accent/40 flex-1',
                  tab === active ? 'font-bold' : 'text-muted-foreground font-medium'
               )}
            >
               {t(tab)}
               {tab === active && (
                  <span className={cn('bg-primary absolute rounded-full', layout === 'bar' ? 'bottom-0 h-1 w-14' : 'bottom-2 h-0.5 w-6')} />
               )}
            </Link>
         ))}
      </nav>
   );
}
