import { createFileRoute } from '@tanstack/react-router';
import { List, Maximize } from 'lucide-react';
import { useTranslations } from 'use-intl';
import { z } from 'zod';

import { Button } from '@/components/ui/button';

import { useAuth } from '@/modules/auth';
import { PlayerLivePresenceProvider } from '@/modules/player/profile/player-live-presence-indicator';
import { FeedList } from '@/modules/social/feed-list';
import { FEED_TABS, FeedTabs, useFeedTab } from '@/modules/social/feed-tabs';
import { HideReports } from '@/modules/social/hide-reports';
import { FeedReel } from '@/modules/social/reel/feed-reel';
import { LiveReel } from '@/modules/social/reel/live-reel';
import { setReelView, useReelView } from '@/modules/social/reel/reel-preferences';
import { buildSeoHead } from '@/shared/seo/metadata';
import { useDesktopLayout } from '@/shared/ui-adjacent/viewport';
import { optionalSearchParamEnum } from '@/shared/url-state/params';

const feedSearchSchema = z.object({ scope: optionalSearchParamEnum(FEED_TABS) });

export const Route = createFileRoute('/feed')({
   validateSearch: (search) => feedSearchSchema.parse(search),
   head: () => buildSeoHead({ title: 'Feed', description: 'See what Beat Saber players are playing and talking about', path: '/feed' }),
   component: FeedRoute
});

function FeedRoute() {
   const t = useTranslations('feed');
   const { user, isSignedOut } = useAuth();
   const tab = useFeedTab() ?? 'everyone';
   const desktop = useDesktopLayout('lg');
   const reelView = useReelView();
   if (!user && !isSignedOut) return null;

   if (tab === 'live' || (tab !== 'you' && (reelView || !desktop))) {
      const header = desktop && (
         <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center">
            <FeedTabs layout="header" />
            {tab !== 'live' && (
               <Button
                  type="button"
                  variant="overlay"
                  size="icon-sm"
                  pill
                  className="pointer-events-auto absolute left-3"
                  aria-label={t('showList')}
                  onClick={() => setReelView(false)}
               >
                  <List />
               </Button>
            )}
         </div>
      );

      return (
         <PlayerLivePresenceProvider>
            <h1 className="sr-only">{t('title')}</h1>
            {tab === 'live' ? <LiveReel header={header} /> : <FeedReel key={tab} scope={tab} header={header} />}
         </PlayerLivePresenceProvider>
      );
   }

   return (
      <div className="mx-auto w-full max-w-160 flex-1 sm:border-x">
         <h1 className="sr-only">{t('title')}</h1>
         <div className="bg-background/90 sticky top-0 z-30 flex items-center border-b backdrop-blur-sm max-lg:hidden">
            <FeedTabs layout="bar" />
            <Button type="button" variant="muted" size="icon-sm" pill className="mx-2" aria-label={t('showReel')} onClick={() => setReelView(true)}>
               <Maximize />
            </Button>
         </div>
         <PlayerLivePresenceProvider>
            {tab === 'you' && <HideReports />}
            <FeedList key={tab} scope={tab} />
         </PlayerLivePresenceProvider>
      </div>
   );
}
