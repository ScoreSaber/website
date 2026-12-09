'use client';

import type { ReactNode } from 'react';

import { FaFilter, FaGlobe, FaUser, FaUserFriends } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { useAuth } from '@/modules/auth';
import type { LeaderboardSearchParams } from '@/modules/maps/detail/map-leaderboard-view/map-leaderboard-view-types';
import type { LeaderboardControllerGetLeaderboardScoresByIdPivot } from '@/shared/api/generated/ApiParams';
import { generateFlagUrl } from '@/shared/components/country-image';
import { CountryRegionFilter } from '@/shared/components/country-region-filter';
import { DebouncedSearchInput } from '@/shared/components/debounced-search-input';
import { FadeInImage } from '@/shared/components/fade-in-image';
import { formatCountryRegionParam, parseCountryRegionParam } from '@/shared/country-region';
import { leaderboardFilterPreferences } from '@/shared/url-state/persisted-filter-preferences';
import { usePersistedParams } from '@/shared/url-state/persisted/use-persisted-params';
import type { RouteLocationBuilder } from '@/shared/url-state/route-location';
import type { SearchParamsRecord } from '@/shared/url-state/search-params';

interface MapLeaderboardFiltersProps<TLocation> {
   search: LeaderboardSearchParams;
   buildLocation: RouteLocationBuilder<LeaderboardSearchParams, TLocation>;
   parseSearch: (search: SearchParamsRecord) => LeaderboardSearchParams | null;
}

export function MapLeaderboardFilters<TLocation>({ search, buildLocation, parseSearch }: MapLeaderboardFiltersProps<TLocation>) {
   const t = useTranslations();
   const { user } = useAuth();
   const { navigate, preload, cancelPreload, saveStorage } = usePersistedParams({
      storageKey: leaderboardFilterPreferences.storageKey,
      search,
      buildLocation,
      parseSearch,
      persistedKeys: user ? leaderboardFilterPreferences.persistedKeys : [],
      legacyStorageKeys: leaderboardFilterPreferences.legacyStorageKeys
   });
   const isLoggedIn = user != null;
   const currentPivot = search.pivot ?? null;
   const currentScope = search.scope === 'country' || search.scope === 'region' ? undefined : search.scope;
   const userCountry = user ? parseCountryRegionParam(user.country) : undefined;
   const userCountryActive =
      isLoggedIn &&
      (search.scope === 'country' || Boolean(userCountry && formatCountryRegionParam(currentScope) === formatCountryRegionParam(userCountry)));
   const viewerRegionActive = isLoggedIn && search.scope === 'region';
   const globalActive = !currentPivot && !userCountryActive && !viewerRegionActive;
   const activeScope = search.scope === 'country' || search.scope === 'region' ? isLoggedIn : Boolean(search.scope);
   const activeFilterCount = (activeScope ? 1 : 0) + (search.search ? 1 : 0) + (currentPivot ? 1 : 0);
   const hasActiveFilters = activeFilterCount > 0;

   function navigateSearch(updates: Partial<LeaderboardSearchParams>) {
      navigate(updates, { scroll: false });
   }

   function preloadHandlers(updates: Partial<LeaderboardSearchParams>) {
      return {
         onMouseEnter: () => preload(updates, { scroll: false }),
         onFocus: () => preload(updates, { scroll: false }),
         onMouseLeave: cancelPreload,
         onBlur: cancelPreload
      };
   }

   const globalUpdates: Partial<LeaderboardSearchParams> = {
      pivot: undefined,
      highlight: undefined,
      scope: userCountryActive || viewerRegionActive ? undefined : search.scope
   };
   const countryUpdates: Partial<LeaderboardSearchParams> = {
      scope: userCountryActive ? undefined : userCountry
   };

   function getPivotUpdates(pivot: LeaderboardControllerGetLeaderboardScoresByIdPivot): Partial<LeaderboardSearchParams> {
      return { pivot: currentPivot === pivot ? undefined : pivot, highlight: undefined };
   }

   function handleGlobalToggle() {
      if (globalActive) return;
      saveStorage({ active_pivot: undefined, active_scope: undefined });
      navigateSearch(globalUpdates);
   }

   function handlePivotToggle(pivot: LeaderboardControllerGetLeaderboardScoresByIdPivot) {
      const nextPivot = currentPivot === pivot ? undefined : pivot;
      saveStorage({ active_pivot: nextPivot });
      navigateSearch({ pivot: nextPivot, highlight: undefined });
   }

   function handleCountryToggle() {
      if (!userCountry) return;
      saveStorage({ active_scope: userCountryActive ? undefined : formatCountryRegionParam(userCountry) });
      navigateSearch(countryUpdates);
   }

   return (
      <Popover>
         <PopoverTrigger
            render={
               <Button
                  variant="filter"
                  size="filter"
                  data-state={hasActiveFilters ? 'active' : 'inactive'}
                  className="cursor-pointer"
                  aria-label={t('common.filters')}
               />
            }
         >
            <FaFilter className="size-2.5" />
            <span className="hidden md:inline">
               {t('common.filters')}
               {hasActiveFilters && ` (${activeFilterCount})`}
            </span>
            {hasActiveFilters && <span className="text-3xs leading-none md:hidden">{activeFilterCount}</span>}
         </PopoverTrigger>
         <PopoverContent size="sm" className="w-64" align="start" initialFocus={false}>
            <div className="flex flex-col gap-2">
               {isLoggedIn && (
                  <>
                     <div className="flex items-center justify-center gap-1.5">
                        <QuickFilterButton
                           active={globalActive}
                           label={t('common.global')}
                           onClick={handleGlobalToggle}
                           {...preloadHandlers(globalUpdates)}
                        >
                           <FaGlobe className="size-3" />
                        </QuickFilterButton>
                        <QuickFilterButton
                           active={currentPivot === 'player'}
                           label={t('common.aroundMe')}
                           onClick={() => handlePivotToggle('player')}
                           {...preloadHandlers(getPivotUpdates('player'))}
                        >
                           <FaUser className="size-3" />
                        </QuickFilterButton>
                        <QuickFilterButton
                           active={currentPivot === 'friends'}
                           label={t('common.friends')}
                           onClick={() => handlePivotToggle('friends')}
                           {...preloadHandlers(getPivotUpdates('friends'))}
                        >
                           <FaUserFriends className="size-3" />
                        </QuickFilterButton>
                        {userCountry && (
                           <QuickFilterButton
                              active={userCountryActive}
                              label={t('common.country')}
                              onClick={handleCountryToggle}
                              {...preloadHandlers(countryUpdates)}
                           >
                              <FadeInImage
                                 src={generateFlagUrl(user.country)}
                                 alt={user.country.toUpperCase()}
                                 width={14}
                                 height={14}
                                 className="pointer-events-none max-w-none"
                              />
                           </QuickFilterButton>
                        )}
                     </div>
                     <Separator />
                  </>
               )}
               <CountryRegionFilter
                  value={currentScope}
                  onChangeAction={(value) => navigateSearch({ scope: value })}
                  compact
                  className="*:flex-1"
                  countryListMaxHeight="7.25rem"
               />
               <DebouncedSearchInput
                  id="leaderboard-search"
                  initialValue={search.search ?? ''}
                  placeholder={t('map.searchPlayersPlaceholder')}
                  clearLabel={t('common.clearSearch')}
                  srLabel={t('map.searchPlayersPlaceholder')}
                  inputClassName="h-8"
                  onSearchAction={(value) => navigateSearch({ search: value })}
               />
            </div>
         </PopoverContent>
      </Popover>
   );
}

function QuickFilterButton({
   active,
   label,
   children,
   ...props
}: {
   active: boolean;
   label: string;
   children: ReactNode;
   onClick: () => void;
   onMouseEnter: () => void;
   onFocus: () => void;
   onMouseLeave: () => void;
   onBlur: () => void;
}) {
   return (
      <Tooltip>
         <TooltipTrigger
            render={
               <Button
                  type="button"
                  variant="filter"
                  size="icon-sm"
                  pill
                  data-state={active ? 'active' : 'inactive'}
                  aria-label={label}
                  className="cursor-pointer"
                  {...props}
               />
            }
         >
            {children}
         </TooltipTrigger>
         <TooltipContent>{label}</TooltipContent>
      </Tooltip>
   );
}
