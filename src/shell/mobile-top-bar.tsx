'use client';

import { useState } from 'react';

import { getRouteApi } from '@tanstack/react-router';
import { Menu } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';

import { useAuth } from '@/modules/auth';
import { PlayerAvatar } from '@/modules/player/shared/player-avatar';
import { FeedTabs, useFeedTab } from '@/modules/social/feed-tabs';
import { NotificationBell } from '@/modules/social/notification-bell';
import { cn } from '@/shared/format/helpers';
import { useHideOnScroll } from '@/shared/ui-adjacent/use-hide-on-scroll';
import { useDesktopLayout } from '@/shared/ui-adjacent/viewport';
import { SidebarNav } from '@/shell/sidebar-nav';
import { SiteLogo } from '@/shell/site-logo';

const homeRoute = getRouteApi('/');

export function MobileTopBar() {
   const tSidebar = useTranslations();
   const { user } = useAuth();
   const [open, setOpen] = useState(false);
   const hidden = useHideOnScroll();
   const desktop = useDesktopLayout('lg');
   const feedTab = useFeedTab();
   const overReel = feedTab !== null && feedTab !== 'you';
   if (desktop) return null;

   return (
      <>
         <header
            className={cn(
               'pt-safe fixed top-0 right-0 left-0 z-50 transition-transform duration-300 ease-in-out lg:hidden',
               overReel
                  ? 'dark dark-surface text-foreground'
                  : 'bg-background/95 supports-backdrop-filter:bg-background/60 border-b backdrop-blur-sm',
               hidden ? '-translate-y-full' : 'translate-y-0'
            )}
         >
            <div className="relative flex h-12 items-center px-4">
               <Button variant="ghost" size="icon-sm" onClick={() => setOpen(true)} aria-label={tSidebar('sidebar.openMenu')}>
                  {user ? (
                     <PlayerAvatar
                        src={user.avatar}
                        version={user.avatarVersion}
                        alt={user.name}
                        width={28}
                        height={28}
                        className="size-7 rounded-full"
                     />
                  ) : (
                     <Menu data-icon className="size-5" />
                  )}
               </Button>

               {feedTab ? (
                  <FeedTabs layout="header" />
               ) : (
                  <homeRoute.Link className="absolute left-1/2 -translate-x-1/2" aria-label="ScoreSaber Home">
                     <SiteLogo size={28} alt={tSidebar('common.scoreSaberLogo')} />
                  </homeRoute.Link>
               )}

               <div className="ml-auto flex w-8 justify-end">
                  <NotificationBell side="bottom" align="end" />
               </div>
            </div>
         </header>

         <Sheet open={open} onOpenChange={setOpen}>
            <SheetContent side="left" className="w-54" showCloseButton={false}>
               <SheetTitle className="sr-only">Menu</SheetTitle>
               <SheetDescription className="sr-only">Navigation menu</SheetDescription>
               <SidebarNav onNavigateAction={() => setOpen(false)} />
            </SheetContent>
         </Sheet>
      </>
   );
}
