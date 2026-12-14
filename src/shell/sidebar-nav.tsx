'use client';

import { memo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { getRouteApi, useLocation, useRouter } from '@tanstack/react-router';
import { Check, ChevronsUpDown, CircleEllipsis, CircleHelp, EllipsisVertical, ExternalLink, LogIn, Plus, Search } from 'lucide-react';
import { FaGlobe } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';

import { useAuth } from '@/modules/auth';
import { PlayerAvatar } from '@/modules/player/shared/player-avatar';
import { useOmniSearch } from '@/modules/search/search-provider';
import { api } from '@/shared/api/ApiInstance';
import { REALM_COOKIE, ppv3Selected } from '@/shared/api/realm';
import { CountryImage } from '@/shared/components/country-image';
import { parseCountryRegionParam } from '@/shared/country-region';
import { cn, formatNumber, rankToPage } from '@/shared/format/helpers';
import { getPlayerRoleStyleAndTitle } from '@/shared/format/styling';
import Permissions from '@/shared/permissions';
import { queryApiData } from '@/shared/result/api';
import { isNavActive, socialLinks, visibleNavItems } from '@/shell/nav-data';
import { NavLink } from '@/shell/nav-link';
import { useSidebar } from '@/shell/sidebar-provider';
import { SidebarFooterSeparator } from '@/shell/sidebar/sidebar-footer-separator';
import { SidebarMoreMenu } from '@/shell/sidebar/sidebar-more-menu';
import { SiteLogo } from '@/shell/site-logo';

const homeRoute = getRouteApi('/');
const ppv3Route = getRouteApi('/ppv3');
const loginRoute = getRouteApi('/login');
const playerRoute = getRouteApi('/u/$playerId');
const rankingsRoute = getRouteApi('/rankings');

const SidebarBrand = memo(function SidebarBrand({ alt, onNavigateAction }: { alt: string; onNavigateAction?: () => void }) {
   const router = useRouter();

   function handleClick(event: React.MouseEvent<HTMLAnchorElement>) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      onNavigateAction?.();
      void router.navigate({ to: '/' });
   }

   return (
      <homeRoute.Link className="flex min-w-0 shrink-0 items-center gap-2.5" onClick={handleClick}>
         <SiteLogo size={28} alt={alt} />
         <span className="sr-only">ScoreSaber</span>
         <span
            aria-hidden="true"
            className="block h-[1.15rem] w-[8rem] shrink-0 bg-current [-webkit-mask:url('/fonts/scoresaber-wordmark-mask.svg')_left_center/contain_no-repeat] [mask:url('/fonts/scoresaber-wordmark-mask.svg')_left_center/contain_no-repeat]"
         />
      </homeRoute.Link>
   );
});

export function SidebarNav({ onNavigateAction }: { onNavigateAction?: () => void }) {
   const location = useLocation();
   const pathname = location.pathname;
   const { user } = useAuth();
   const { setOpen: setSearchOpen } = useOmniSearch();
   const { isMac } = useSidebar();
   const t = useTranslations();
   const tNav = useTranslations('nav');
   const [playerNameClass] = getPlayerRoleStyleAndTitle(user);
   const items = visibleNavItems(user?.permissions);

   return (
      <div className="pt-safe pb-safe flex h-full flex-col">
         <div className="p-4">
            <div className="flex items-center gap-2.5">
               <SidebarBrand alt={t('common.scoreSaberLogo')} onNavigateAction={onNavigateAction} />
               <div className="-mr-2 ml-auto flex shrink-0 items-center gap-0.5 xl:mr-0">
                  <Popover>
                     <PopoverTrigger render={<Button variant="muted" size="icon-xs" aria-label={t('sidebar.switchRealm')} />}>
                        <ChevronsUpDown data-icon />
                     </PopoverTrigger>
                     <PopoverContent
                        side="right"
                        align="start"
                        collisionAvoidance={{ side: 'none', align: 'none', fallbackAxisSide: 'none' }}
                        collisionPadding={16}
                        size="sm"
                        className="w-44 xl:w-56"
                     >
                        <div className="mb-2 flex items-center justify-between">
                           <p className="text-muted-foreground cursor-default text-xs font-medium select-none">{t('sidebar.activeRealm')}</p>
                           <Button
                              render={<a href="https://www.patreon.com/posts/157688806" target="_blank" rel="noreferrer" />}
                              nativeButton={false}
                              variant="muted"
                              size="icon-xs"
                              className="cursor-pointer"
                           >
                              <CircleHelp data-icon />
                           </Button>
                        </div>
                        <RealmOptions onNavigateAction={onNavigateAction} />
                        <Separator className="my-3" />
                        <Button variant="ghost" size="sm" disabled className="w-full justify-start">
                           <Plus data-icon />
                           {t('sidebar.joinRealm')}
                        </Button>
                     </PopoverContent>
                  </Popover>
               </div>
            </div>

            {/* social links */}
            <div className="mt-2 -ml-1 flex items-center gap-0.5">
               {socialLinks.map(({ href, label, Icon }) => (
                  <a
                     key={label}
                     href={href}
                     target="_blank"
                     rel="noreferrer"
                     aria-label={label}
                     className="text-muted-foreground hover:text-primary rounded-md p-1.5 transition-colors"
                  >
                     <Icon className="size-3.5 fill-current" aria-hidden="true" />
                  </a>
               ))}
            </div>
         </div>

         <Separator />

         {/* search */}
         <div className="px-3 pt-3">
            <Button variant="filter" size="sm" onClick={() => setSearchOpen(true)} className="w-full justify-start">
               <Search data-icon />
               <span className="flex-1 text-left">{t('common.searchPlaceholder')}</span>
               <Kbd>{isMac ? '⌘K' : 'Ctrl+K'}</Kbd>
            </Button>
         </div>

         {/* main nav */}
         <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
            {items.primary.map((item) => (
               <Button
                  key={item.key}
                  render={<NavLink route={item.route} onClick={onNavigateAction} />}
                  nativeButton={false}
                  variant="nav"
                  size="nav"
                  data-state={isNavActive(pathname, item.route) ? 'active' : undefined}
                  className="cursor-pointer justify-start"
               >
                  {item.icon}
                  {tNav(item.key)}
               </Button>
            ))}

            <Separator className="my-2" />

            {items.secondary.map((item) => (
               <Button
                  key={item.key}
                  render={
                     item.external ? (
                        <a href={item.href} target="_blank" rel="noreferrer" onClick={onNavigateAction} />
                     ) : (
                        <NavLink route={item.route} onClick={onNavigateAction} />
                     )
                  }
                  nativeButton={false}
                  variant="nav"
                  size="nav"
                  data-state={!item.external && isNavActive(pathname, item.route) ? 'active' : undefined}
                  className="cursor-pointer justify-start"
               >
                  {item.icon}
                  <span className="flex-1">{tNav(item.key)}</span>
                  {item.external && <ExternalLink data-icon className="ml-auto size-3" aria-hidden="true" />}
               </Button>
            ))}
         </nav>

         <SidebarFooterSeparator withScene />

         {/* bottom: user + theme */}
         <div className="flex flex-col gap-1 px-3 pt-3 pb-1">
            {user ? (
               <div className="flex w-full items-center gap-1.5">
                  <div className="hover:bg-accent/40 min-w-0 flex-1 rounded-md px-2 py-1.5 transition-colors">
                     <div className="flex min-w-0 items-center gap-2">
                        <playerRoute.Link params={{ playerId: user.id }} onClick={onNavigateAction} className="shrink-0 translate-y-1 self-center">
                           <PlayerAvatar
                              src={user.avatar}
                              version={user.avatarVersion}
                              alt={user.name}
                              width={32}
                              height={32}
                              className="h-8 w-8 rounded-full"
                           />
                        </playerRoute.Link>
                        <div className="min-w-0 flex-1">
                           <playerRoute.Link
                              params={{ playerId: user.id }}
                              onClick={onNavigateAction}
                              className="text-foreground block min-w-0 overflow-hidden"
                           >
                              <span className={cn(playerNameClass, 'block truncate text-sm font-medium')}>{user.name}</span>
                           </playerRoute.Link>
                           {!user.banned && !user.inactive && (
                              <div className="text-muted-foreground text-2xs mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-none sm:text-xs">
                                 <rankingsRoute.Link
                                    search={{ page: rankToPage(user.stats.rank, 50), highlight: user.id, includeInactive: 'false' }}
                                    onClick={onNavigateAction}
                                    className="hover:text-foreground flex items-center gap-0.5 whitespace-nowrap transition-colors"
                                 >
                                    <FaGlobe className="size-2 shrink-0 sm:size-2.5" />
                                    <span className="tabular-nums">#{formatNumber(user.stats.rank)}</span>
                                 </rankingsRoute.Link>
                                 <rankingsRoute.Link
                                    search={{
                                       page: rankToPage(user.stats.countryRank, 50),
                                       countries: parseCountryRegionParam(user.country),
                                       highlight: user.id,
                                       includeInactive: 'false'
                                    }}
                                    onClick={onNavigateAction}
                                    className="hover:text-foreground flex items-center gap-0.5 whitespace-nowrap transition-colors"
                                 >
                                    <CountryImage country={user.country} size={10} />
                                    <span className="tabular-nums">#{formatNumber(user.stats.countryRank)}</span>
                                 </rankingsRoute.Link>
                              </div>
                           )}
                        </div>
                     </div>
                  </div>
                  <SidebarMoreMenu
                     side="top"
                     trigger={
                        <Button variant="muted" size="icon-sm" pill aria-label={t('sidebar.more')}>
                           <EllipsisVertical data-icon />
                        </Button>
                     }
                  />
               </div>
            ) : (
               <>
                  <Button
                     render={<loginRoute.Link search={pathname === loginRoute.id ? {} : { redirectTo: location.href }} onClick={onNavigateAction} />}
                     nativeButton={false}
                     variant="nav"
                     size="nav"
                     className="w-full cursor-pointer justify-start"
                  >
                     <LogIn data-icon />
                     {t('sidebar.logIn')}
                  </Button>
                  <SidebarMoreMenu
                     side="top"
                     trigger={
                        <Button variant="nav" size="nav" className="w-full justify-start" aria-label={t('sidebar.more')}>
                           <CircleEllipsis data-icon />
                           {t('sidebar.more')}
                        </Button>
                     }
                  />
               </>
            )}
         </div>
      </div>
   );
}

function RealmOptions({ onNavigateAction }: { onNavigateAction?: () => void }) {
   const t = useTranslations('sidebar');
   const { user } = useAuth();
   const eligible = !!user && Permissions.checkPermissionNumber(user.permissions, Permissions.groups.PP_EARLY_ACCESS);
   const { data: realms, isLoading } = useQuery({
      queryKey: ['realms', user?.id],
      queryFn: () => queryApiData(api.realm.realmControllerGetRealms()),
      enabled: eligible,
      staleTime: 60_000
   });
   const ppv3Available = eligible && realms?.some((realm) => realm.name === 'PPv3' && realm.isAcceptingScores);
   const mirrorSelected = !!ppv3Available && ppv3Selected();
   const showTeaser = !isLoading && !ppv3Available;

   function selectRealm(mirror: boolean) {
      if (mirrorSelected === mirror) return;
      document.cookie = mirror ? `${REALM_COOKIE}=PPv3; Path=/; SameSite=Lax` : `${REALM_COOKIE}=; Path=/; Max-Age=0`;
      window.location.reload();
   }

   return (
      <div className="flex flex-col gap-1">
         <Button
            variant="ghost"
            size="sm"
            className={cn('w-full justify-start', showTeaser && 'cursor-pointer')}
            nativeButton={!showTeaser}
            render={showTeaser ? <ppv3Route.Link onClick={onNavigateAction} /> : undefined}
            disabled={isLoading}
            aria-pressed={showTeaser ? undefined : mirrorSelected}
            onClick={showTeaser ? undefined : () => selectRealm(true)}
         >
            <Check data-icon className={cn('text-primary', !mirrorSelected && 'invisible')} />
            {t('ppv3')}
         </Button>
         <Button variant="ghost" size="sm" className="w-full justify-start" aria-pressed={!mirrorSelected} onClick={() => selectRealm(false)}>
            <Check data-icon className={cn('text-primary', mirrorSelected && 'invisible')} />
            {t('main')}
         </Button>
      </div>
   );
}
