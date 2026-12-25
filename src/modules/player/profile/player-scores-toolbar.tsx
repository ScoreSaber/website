'use client';

import { useState } from 'react';

import { useLocation } from '@tanstack/react-router';
import type { IconType } from 'react-icons';
import { FaBullseye, FaClock, FaTrophy } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { buttonVariants } from '@/components/ui/button';

import { useDenyahMode } from '@/modules/player/denyah/denyah-mode-context';
import { Runaway } from '@/modules/player/denyah/runaway';
import type { PlayerProfileCustomizationStyle } from '@/modules/player/profile/player-profile-accent';
import type { SuggestionList } from '@/modules/player/profile/player-suggestions';
import type { PlayerControllerGetPlayerScoresSort } from '@/shared/api/generated/ApiParams';
import { DebouncedSearchInput } from '@/shared/components/debounced-search-input';
import { Icons } from '@/shared/components/icons';
import { cn } from '@/shared/format/helpers';
import { usePersistedParams } from '@/shared/url-state/persisted/use-persisted-params';
import type { RouteLocationBuilder } from '@/shared/url-state/route-location';
import type { SearchParamsRecord } from '@/shared/url-state/search-params';

type PlayerScoresSearch = SearchParamsRecord & {
   page?: number;
   sort?: PlayerControllerGetPlayerScoresSort;
   search?: string;
   suggestions?: SuggestionList;
};

type ScoresView = PlayerControllerGetPlayerScoresSort | 'suggestions';

type PendingView = {
   view: ScoresView;
   fromView: ScoresView;
   fromPathname: string;
};

export function PlayerScoresToolbar<TLocation>({
   search,
   buildLocation,
   parseSearch,
   customization,
   showSuggestions
}: {
   search: PlayerScoresSearch;
   buildLocation: RouteLocationBuilder<PlayerScoresSearch, TLocation>;
   parseSearch: (search: SearchParamsRecord) => PlayerScoresSearch | null;
   customization: PlayerProfileCustomizationStyle;
   showSuggestions: boolean;
}) {
   const t = useTranslations();
   const denyahMode = useDenyahMode();
   const { navigate, preload, cancelPreload } = usePersistedParams({ storageKey: 'player-scores-toolbar', search, buildLocation, parseSearch });
   const pathname = useLocation({ select: (location) => location.pathname });
   const currentView: ScoresView = search.suggestions ? 'suggestions' : (search.sort ?? 'top');
   const [pendingView, setPendingView] = useState<PendingView | null>(null);

   if (pendingView && (pendingView.fromView !== currentView || pendingView.fromPathname !== pathname)) setPendingView(null);

   const views: { view: ScoresView; icon: IconType; label: string; search: PlayerScoresSearch }[] = [
      { view: 'top', icon: FaTrophy, label: t('player.topScores'), search: { sort: 'top', suggestions: undefined } },
      { view: 'recent', icon: FaClock, label: t('player.recentScores'), search: { sort: 'recent', suggestions: undefined } }
   ];
   if (showSuggestions) {
      views.push({
         view: 'suggestions',
         icon: FaBullseye,
         label: t('player.suggestions'),
         search: { sort: undefined, search: undefined, suggestions: 'next' }
      });
   }

   return (
      <div className="flex w-full flex-col items-center gap-3 text-sm">
         <div className="flex flex-wrap justify-center gap-2">
            {views.map(({ view, icon: Icon, label, search: viewSearch }) => {
               const loading = pendingView?.view === view;
               const active = currentView === view || loading;

               return (
                  <Runaway key={view} enabled={denyahMode}>
                     <button
                        type="button"
                        disabled={pendingView !== null}
                        onMouseEnter={() => preload(viewSearch, { scroll: false })}
                        onFocus={() => preload(viewSearch, { scroll: false })}
                        onMouseLeave={cancelPreload}
                        onBlur={cancelPreload}
                        onClick={() => {
                           if (view === currentView) return;
                           setPendingView({ view, fromView: currentView, fromPathname: pathname });
                           navigate(viewSearch, { scroll: false });
                        }}
                        className={cn(
                           active
                              ? cn(
                                   buttonVariants({ size: 'sm' }),
                                   'bg-profile-accent text-profile-accent-active-foreground hover:bg-profile-accent/90'
                                )
                              : cn(
                                   buttonVariants({ variant: 'secondary', size: 'sm' }),
                                   customization.accentColor && 'text-profile-accent-foreground'
                                ),
                           'cursor-pointer'
                        )}
                     >
                        {loading ? (
                           <Icons.spinner data-icon="inline-start" className="animate-spin" />
                        ) : (
                           <Icon data-icon="inline-start" className="max-sm:hidden" />
                        )}
                        {label}
                     </button>
                  </Runaway>
               );
            })}
         </div>

         {!search.suggestions && (
            <DebouncedSearchInput
               id="score-search"
               className="w-88 max-w-full"
               initialValue={search.search ?? ''}
               placeholder={t('player.searchScoresPlaceholder')}
               clearLabel={t('common.clearSearch')}
               srLabel={t('player.searchScores')}
               onSearchAction={(value) => navigate({ search: value }, { scroll: false })}
            />
         )}
      </div>
   );
}
