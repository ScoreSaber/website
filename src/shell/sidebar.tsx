'use client';

import { useSyncExternalStore } from 'react';

import { getRouteApi, useLocation } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, CircleEllipsis, LogIn, Search } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { useAuth } from '@/modules/auth';
import { PlayerAvatar } from '@/modules/player/shared/player-avatar';
import { useOmniSearch } from '@/modules/search/search-provider';
import { NotificationBell } from '@/modules/social/notification-bell';
import { cn } from '@/shared/format/helpers';
import { useDesktopLayout } from '@/shared/ui-adjacent/viewport';
import { isNavActive, visibleNavItems } from '@/shell/nav-data';
import { NavLink } from '@/shell/nav-link';
import { SidebarNav } from '@/shell/sidebar-nav';
import { useSidebar } from '@/shell/sidebar-provider';
import { SidebarFooterSeparator } from '@/shell/sidebar/sidebar-footer-separator';
import { SidebarMoreMenu } from '@/shell/sidebar/sidebar-more-menu';
import { SiteLogo } from '@/shell/site-logo';

const homeRoute = getRouteApi('/');
const loginRoute = getRouteApi('/login');
const playerRoute = getRouteApi('/u/$playerId');

function CollapsedSidebar({ onExpand }: { onExpand: () => void }) {
   const location = useLocation();
   const { user, isSignedOut } = useAuth();
   const { setOpen: setSearchOpen } = useOmniSearch();
   const tNav = useTranslations('nav');
   const tSidebar = useTranslations();
   const items = visibleNavItems(user?.permissions);

   return (
      <>
         <div className="flex justify-center p-3">
            <homeRoute.Link aria-label="ScoreSaber Home">
               <SiteLogo size={24} alt={tSidebar('common.scoreSaberLogo')} />
            </homeRoute.Link>
         </div>

         <Separator />

         <nav className="flex flex-1 flex-col gap-1 overflow-x-hidden overflow-y-auto p-2">
            <Tooltip>
               <TooltipTrigger render={<Button variant="nav" size="nav" onClick={() => setSearchOpen(true)} />}>
                  <Search data-icon />
               </TooltipTrigger>
               <TooltipContent side="right">{tNav('search')}</TooltipContent>
            </Tooltip>
            {items.primary.map((item) => (
               <Tooltip key={item.key}>
                  <TooltipTrigger
                     render={
                        <Button
                           render={<NavLink route={item.route} />}
                           nativeButton={false}
                           variant="nav"
                           size="nav"
                           data-state={isNavActive(location.pathname, item.route) ? 'active' : undefined}
                           className="cursor-pointer"
                        />
                     }
                  >
                     {item.icon}
                  </TooltipTrigger>
                  <TooltipContent side="right">{tNav(item.key)}</TooltipContent>
               </Tooltip>
            ))}

            <Separator className="my-2" />

            {items.secondary.map((item) => (
               <Tooltip key={item.key}>
                  <TooltipTrigger
                     render={
                        <Button
                           render={item.external ? <a href={item.href} target="_blank" rel="noreferrer" /> : <NavLink route={item.route} />}
                           nativeButton={false}
                           variant="nav"
                           size="nav"
                           data-state={!item.external && isNavActive(location.pathname, item.route) ? 'active' : undefined}
                           className="cursor-pointer"
                        />
                     }
                  >
                     {item.icon}
                  </TooltipTrigger>
                  <TooltipContent side="right">{tNav(item.key)}</TooltipContent>
               </Tooltip>
            ))}
         </nav>

         <SidebarFooterSeparator />

         <div className="flex flex-col gap-1 p-2">
            {(user || isSignedOut) && (
               <Tooltip>
                  <TooltipTrigger
                     render={
                        <Button
                           render={
                              user ? (
                                 <playerRoute.Link params={{ playerId: user.id }} />
                              ) : (
                                 <loginRoute.Link search={location.pathname === loginRoute.id ? {} : { redirectTo: location.href }} />
                              )
                           }
                           nativeButton={false}
                           variant="nav"
                           size="nav"
                           className="cursor-pointer"
                        />
                     }
                  >
                     {user ? (
                        <PlayerAvatar
                           src={user.avatar}
                           version={user.avatarVersion}
                           alt={user.name}
                           width={24}
                           height={24}
                           className="size-6 rounded-md"
                        />
                     ) : (
                        <LogIn data-icon />
                     )}
                  </TooltipTrigger>
                  <TooltipContent side="right">{user ? user.name : tSidebar('sidebar.logIn')}</TooltipContent>
               </Tooltip>
            )}
            <div className="flex flex-col items-center gap-1">
               <NotificationBell side="right" align="end" />
               <SidebarMoreMenu
                  side="top"
                  trigger={
                     <Button variant="muted" size="icon-sm" pill aria-label={tSidebar('sidebar.more')}>
                        <CircleEllipsis data-icon />
                     </Button>
                  }
               />
            </div>
            <Tooltip>
               <TooltipTrigger render={<Button variant="nav" size="nav" onClick={onExpand} />}>
                  <ChevronRight data-icon />
               </TooltipTrigger>
               <TooltipContent side="right">{tSidebar('sidebar.expand')}</TooltipContent>
            </Tooltip>
         </div>
      </>
   );
}

function ExpandedSidebar({ onCollapse }: { onCollapse: () => void }) {
   const tSidebar = useTranslations();
   const { isMac } = useSidebar();

   const shortcut = isMac ? '⌘⇧S' : 'Ctrl+Shift+S';

   return (
      <>
         <SidebarNav />
         <div className="px-3 pb-3">
            <Button variant="nav" size="nav" onClick={onCollapse} className="w-full justify-start">
               <ChevronLeft data-icon />
               <span className="flex-1 text-left">{tSidebar('sidebar.collapse')}</span>
               <Kbd>{shortcut}</Kbd>
            </Button>
         </div>
      </>
   );
}

const subscribeNothing = () => () => {};

export function Sidebar() {
   const { collapsed, toggle } = useSidebar();
   const desktop = useDesktopLayout('lg');
   const hydrated = useSyncExternalStore(
      subscribeNothing,
      () => true,
      () => false
   );
   if (!desktop) return null;

   return (
      <aside
         className={cn(
            'bg-background transition-width fixed top-0 left-0 z-40 hidden h-screen flex-col overflow-x-hidden border-r duration-300 ease-in-out lg:flex',
            collapsed ? 'w-14' : 'w-61 3xl:w-68'
         )}
      >
         <div className="relative h-full w-full">
            <div
               aria-hidden={!collapsed}
               inert={!collapsed}
               className={cn(
                  'absolute inset-0 w-14 flex flex-col transition-opacity duration-300 ease-in-out',
                  collapsed ? 'opacity-100' : 'opacity-0 pointer-events-none'
               )}
            >
               {(collapsed || hydrated) && <CollapsedSidebar onExpand={toggle} />}
            </div>
            <div
               aria-hidden={collapsed}
               inert={collapsed}
               className={cn(
                  'absolute inset-0 w-61 3xl:w-68 flex flex-col transition-opacity duration-300 ease-in-out',
                  collapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'
               )}
            >
               {(!collapsed || hydrated) && <ExpandedSidebar onCollapse={toggle} />}
            </div>
         </div>
      </aside>
   );
}
