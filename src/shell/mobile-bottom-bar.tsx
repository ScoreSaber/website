'use client';

import { useLocation } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { useOmniSearch } from '@/modules/search/search-provider';
import { cn } from '@/shared/format/helpers';
import { useDesktopLayout } from '@/shared/ui-adjacent/viewport';
import { bottomBarItems, isNavActive } from '@/shell/nav-data';
import { NavLink } from '@/shell/nav-link';
import { useHideOnScroll } from '@/shell/use-hide-on-scroll';

const itemClass = 'flex touch-manipulation flex-col items-center gap-0.5 px-2 py-1 text-3xs font-medium transition-colors';

export function MobileBottomBar() {
   const pathname = useLocation({ select: (location) => location.pathname });
   const hidden = useHideOnScroll();
   const { setOpen: setSearchOpen } = useOmniSearch();
   const tNav = useTranslations('nav');
   const desktop = useDesktopLayout('lg');
   if (desktop) return null;

   return (
      <nav
         className={cn(
            'bg-background/95 supports-backdrop-filter:bg-background/60 pb-safe fixed right-0 bottom-0 left-0 z-50 border-t backdrop-blur-sm transition-transform duration-300 ease-in-out lg:hidden',
            hidden ? 'translate-y-full' : 'translate-y-0'
         )}
      >
         <div className="flex h-14 items-center justify-around">
            {bottomBarItems.map((item) =>
               'action' in item ? (
                  <button
                     key={item.key}
                     type="button"
                     onClick={() => setSearchOpen(true)}
                     className={cn(itemClass, 'text-muted-foreground hover:text-foreground')}
                  >
                     {item.icon}
                     <span>{tNav(item.shortKey)}</span>
                  </button>
               ) : (
                  <NavLink
                     key={item.key}
                     route={item.route}
                     className={cn(itemClass, isNavActive(pathname, item.route) ? 'text-primary' : 'text-muted-foreground')}
                  >
                     {item.icon}
                     <span>{tNav(item.shortKey)}</span>
                  </NavLink>
               )
            )}
         </div>
      </nav>
   );
}
