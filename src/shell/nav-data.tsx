import type { RegisteredRouter, RouteIds } from '@tanstack/react-router';
import { BookOpen, Heart, Home, MessageSquareText, RadioTower, Search, Smartphone, Users } from 'lucide-react';
import { FaList, FaMap, FaMedal } from 'react-icons/fa';
import type { Messages } from 'use-intl';

import { canUseLivePlatform } from '@/modules/live/lib/permissions';
import { Icons } from '@/shared/components/icons';
import Permissions from '@/shared/permissions';

type NavKey = keyof Messages['nav'];
export type AppNavRoute = 'home' | 'maps' | 'rankings' | 'rankRequests' | 'live' | 'questInstaller' | 'team' | 'support';
type NavItem = { key: NavKey; shortKey: NavKey; icon: React.ReactNode; route: AppNavRoute };
type SearchNavItem = { key: NavKey; shortKey: NavKey; icon: React.ReactNode; action: 'search' };
type InternalSecondaryItem = { key: NavKey; icon: React.ReactNode; route: AppNavRoute; external: false };
type ExternalSecondaryItem = { key: NavKey; icon: React.ReactNode; href: string; external: true };

const homeItem: NavItem = { key: 'home', shortKey: 'home', icon: <Home data-icon className="size-4" aria-hidden="true" />, route: 'home' };
const mapsItem: NavItem = {
   key: 'maps',
   shortKey: 'maps',
   icon: <FaMap data-icon className="size-4 fill-current" aria-hidden="true" />,
   route: 'maps'
};
const rankingsItem: NavItem = {
   key: 'rankings',
   shortKey: 'rankings',
   icon: <FaMedal data-icon className="size-4 fill-current" aria-hidden="true" />,
   route: 'rankings'
};
const rankRequestsItem: NavItem = {
   key: 'rankRequests',
   shortKey: 'requests',
   icon: <FaList data-icon className="size-4 fill-current" aria-hidden="true" />,
   route: 'rankRequests'
};
const liveItem: NavItem = {
   key: 'livePlatform',
   shortKey: 'livePlatform',
   icon: <RadioTower data-icon className="size-4" aria-hidden="true" />,
   route: 'live'
};

const navItems = [homeItem, mapsItem, rankingsItem, rankRequestsItem, liveItem];

export const bottomBarItems: (NavItem | SearchNavItem)[] = [
   homeItem,
   { key: 'search', shortKey: 'search', icon: <Search data-icon className="size-4" aria-hidden="true" />, action: 'search' },
   mapsItem,
   rankingsItem,
   rankRequestsItem
];

const secondaryItems: (InternalSecondaryItem | ExternalSecondaryItem)[] = [
   { key: 'wiki', icon: <BookOpen data-icon className="size-4" aria-hidden="true" />, href: 'https://wiki.scoresaber.com', external: true },
   {
      key: 'feedbackHub',
      icon: <MessageSquareText data-icon className="size-4" aria-hidden="true" />,
      href: 'https://hub.scoresaber.com',
      external: true
   },
   { key: 'questInstaller', icon: <Smartphone data-icon className="size-4" aria-hidden="true" />, route: 'questInstaller', external: false },
   { key: 'team', icon: <Users data-icon className="size-4" aria-hidden="true" />, route: 'team', external: false },
   { key: 'support', icon: <Heart data-icon className="size-4" aria-hidden="true" />, route: 'support', external: false }
];

export function visibleNavItems(permissions: number | undefined) {
   return {
      primary: navItems.filter((item) => item.route !== 'live' || canUseLivePlatform(permissions)),
      secondary: secondaryItems.filter((item) => item.key !== 'support' || !Permissions.isSupporter(permissions ?? 0))
   };
}

export const socialLinks = [
   { href: 'https://discord.gg/scoresaber', label: 'Discord', Icon: Icons.discord },
   { href: 'https://patreon.com/scoresaber', label: 'Patreon', Icon: Icons.patreon },
   { href: 'https://bsky.app/profile/scoresaber.com', label: 'Bluesky', Icon: Icons.bluesky },
   { href: 'https://x.com/scoresaber', label: 'X', Icon: Icons.twitter },
   { href: 'https://youtube.com/@ScoreSaber', label: 'YouTube', Icon: Icons.youtube }
];

export const githubLink = { href: 'https://github.com/ScoreSaber/website', label: 'GitHub', Icon: Icons.github };

function navRouteId(route: AppNavRoute): RouteIds<RegisteredRouter['routeTree']> {
   switch (route) {
      case 'home':
         return '/';
      case 'maps':
         return '/maps';
      case 'rankings':
         return '/rankings';
      case 'rankRequests':
         return '/ranking/requests';
      case 'live':
         return '/live/';
      case 'questInstaller':
         return '/quest';
      case 'team':
         return '/team';
      case 'support':
         return '/support';
   }
}

export function isNavActive(pathname: string, route: AppNavRoute) {
   return route === 'home' ? pathname === '/' : pathname.startsWith(navRouteId(route));
}
