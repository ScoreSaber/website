'use client';

import { useState } from 'react';

import { useLocation } from '@tanstack/react-router';
import type { IconType } from 'react-icons';
import { FaClock, FaTrophy } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { buttonVariants } from '@/components/ui/button';

import { useDenyahMode } from '@/modules/player/denyah/denyah-mode-context';
import { Runaway } from '@/modules/player/denyah/runaway';
import type { PlayerProfileCustomizationStyle } from '@/modules/player/profile/player-profile-accent';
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
};

type PendingSort = {
   sort: PlayerControllerGetPlayerScoresSort;
   fromSort: PlayerControllerGetPlayerScoresSort;
   fromPathname: string;
};

export function PlayerScoresToolbar<TLocation>({
   search,
   buildLocation,
   parseSearch,
   customization
}: {
   search: PlayerScoresSearch;
   buildLocation: RouteLocationBuilder<PlayerScoresSearch, TLocation>;
   parseSearch: (search: SearchParamsRecord) => PlayerScoresSearch | null;
   customization: PlayerProfileCustomizationStyle;
}) {
   const t = useTranslations();
   const denyahMode = useDenyahMode();
   const { navigate, preload, cancelPreload } = usePersistedParams({ storageKey: 'player-scores-toolbar', search, buildLocation, parseSearch });
   const pathname = useLocation({ select: (location) => location.pathname });
   const currentSort = search.sort ?? 'top';
   const [pendingSort, setPendingSort] = useState<PendingSort | null>(null);

   if (pendingSort && (pendingSort.fromSort !== currentSort || pendingSort.fromPathname !== pathname)) setPendingSort(null);

   const sortOptions: { sort: PlayerControllerGetPlayerScoresSort; icon: IconType; label: string }[] = [
      { sort: 'top', icon: FaTrophy, label: t('player.topScores') },
      { sort: 'recent', icon: FaClock, label: t('player.recentScores') }
   ];

   return (
      <div className="flex w-88 flex-col items-center gap-3 text-sm">
         <div className="flex gap-2">
            {sortOptions.map(({ sort, icon: Icon, label }) => {
               const loading = pendingSort?.sort === sort;
               const active = currentSort === sort || loading;

               return (
                  <Runaway key={sort} enabled={denyahMode}>
                     <button
                        type="button"
                        disabled={pendingSort !== null}
                        onMouseEnter={() => preload({ sort }, { scroll: false })}
                        onFocus={() => preload({ sort }, { scroll: false })}
                        onMouseLeave={cancelPreload}
                        onBlur={cancelPreload}
                        onClick={() => {
                           setPendingSort({ sort, fromSort: currentSort, fromPathname: pathname });
                           navigate({ sort }, { scroll: false });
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
                        {loading ? <Icons.spinner data-icon="inline-start" className="animate-spin" /> : <Icon data-icon="inline-start" />}
                        {label}
                     </button>
                  </Runaway>
               );
            })}
         </div>

         <DebouncedSearchInput
            id="score-search"
            initialValue={search.search ?? ''}
            placeholder={t('player.searchScoresPlaceholder')}
            clearLabel={t('common.clearSearch')}
            srLabel={t('player.searchScores')}
            onSearchAction={(value) => navigate({ search: value }, { scroll: false })}
         />
      </div>
   );
}
