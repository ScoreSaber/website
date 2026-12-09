'use client';

import { useState, type ReactNode } from 'react';

import { FaBroadcastTower, FaChevronDown, FaGlobe, FaTimes, FaUser, FaUserFriends } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { useAuth } from '@/modules/auth';
import { useLivePlayersState } from '@/modules/player/profile/player-live-presence-indicator';
import type { RankingsSearch } from '@/modules/rankings/rankings-table';
import type { PlayerControllerGetPlayersPivot } from '@/shared/api/generated/ApiParams';
import { generateFlagUrl } from '@/shared/components/country-image';
import { CountryRegionFilter } from '@/shared/components/country-region-filter';
import { DebouncedSearchInput } from '@/shared/components/debounced-search-input';
import { FadeInImage } from '@/shared/components/fade-in-image';
import { FilterPill } from '@/shared/components/filter-pill';
import { Icons } from '@/shared/components/icons';
import { PaginationArrow } from '@/shared/components/pagination';
import { formatCountryRegionParam, parseCountryRegionParam } from '@/shared/country-region';
import { cn } from '@/shared/format/helpers';
import { removeStorageValue } from '@/shared/result/storage';
import { rankingFilterPreferences } from '@/shared/url-state/persisted-filter-preferences';
import { usePersistedParams } from '@/shared/url-state/persisted/use-persisted-params';
import type { RouteLocationBuilder } from '@/shared/url-state/route-location';
import type { SearchParamsRecord } from '@/shared/url-state/search-params';
import { updateSearchParams } from '@/shared/url-state/update-search-params';

interface RankingsFiltersProps<TLocation> {
   currentPage: number;
   totalPages: number;
   includeInactive: boolean;
   live: boolean;
   search: RankingsSearch;
   buildLocation: RouteLocationBuilder<RankingsSearch, TLocation>;
   parseSearch: (search: SearchParamsRecord) => RankingsSearch | null;
   initialFiltersOpen: boolean;
}

export function RankingsFilters<TLocation>({
   currentPage,
   totalPages,
   includeInactive,
   live,
   search,
   buildLocation,
   parseSearch,
   initialFiltersOpen
}: RankingsFiltersProps<TLocation>) {
   const { user } = useAuth();
   const t = useTranslations();
   const livePlayers = useLivePlayersState();
   const liveAvailable = livePlayers === 'available' || live;
   const { navigate, preload, preloadClearAll, cancelPreload, loadStorage, saveStorage } = usePersistedParams({
      storageKey: rankingFilterPreferences.storageKey,
      search,
      buildLocation,
      parseSearch,
      persistedKeys: user ? rankingFilterPreferences.authPersistedKeys : rankingFilterPreferences.persistedKeys,
      legacyStorageKeys: rankingFilterPreferences.legacyStorageKeys
   });

   const currentSearch = search.search;
   const currentCountries = search.countries;
   const currentPivot = search.pivot;
   const userCountry = user ? parseCountryRegionParam(user.country) : undefined;
   const userCountryActive = Boolean(userCountry && formatCountryRegionParam(currentCountries) === formatCountryRegionParam(userCountry));
   const globalActive = !currentPivot && !userCountryActive;

   const [filtersOpen, setFiltersOpen] = useState(() => {
      const stored = loadStorage().filtersOpen;
      return stored == null ? initialFiltersOpen : stored === 'true';
   });
   const isPlayerPivot = currentPivot === 'player';
   const showPagination = totalPages > 1 && !isPlayerPivot;

   const globalUpdates: Partial<RankingsSearch> = {
      pivot: undefined,
      highlight: undefined,
      countries: userCountryActive ? undefined : currentCountries
   };
   const countryUpdates: Partial<RankingsSearch> = { countries: userCountryActive ? undefined : userCountry };

   function getPivotUpdates(pivot: PlayerControllerGetPlayersPivot): Partial<RankingsSearch> {
      if (currentPivot === pivot) return { pivot: undefined, highlight: undefined };
      return { pivot, highlight: pivot === 'player' && user ? user.id : undefined };
   }

   function preloadHandlers(updates: Partial<RankingsSearch>) {
      return {
         onMouseEnter: () => preload(updates),
         onFocus: () => preload(updates),
         onMouseLeave: cancelPreload,
         onBlur: cancelPreload
      };
   }

   function handleGlobalToggle() {
      if (globalActive) return;
      removeStorageValue(rankingFilterPreferences.pivotStorageKey);
      navigate(globalUpdates);
   }

   function handlePivotToggle(pivot: PlayerControllerGetPlayersPivot) {
      removeStorageValue(rankingFilterPreferences.pivotStorageKey);
      navigate(getPivotUpdates(pivot));
   }

   function handleCountryToggle() {
      if (!userCountry) return;
      navigate(countryUpdates);
   }

   function handleClearAll() {
      removeStorageValue(rankingFilterPreferences.pivotStorageKey);
      navigate({
         search: undefined,
         countries: undefined,
         includeInactive: undefined,
         live: undefined,
         pivot: undefined,
         highlight: undefined
      });
   }

   const activeFilterCount =
      (currentPivot ? 1 : 0) +
      (currentCountries ? 1 : 0) +
      (includeInactive ? 1 : 0) +
      (live ? 1 : 0) +
      (currentSearch && currentSearch.length >= 3 ? 1 : 0);
   const hasActiveFilters = activeFilterCount > 0;
   const getPageLocation = (page: number) => buildLocation(updateSearchParams(search, { page: page > 1 ? page : undefined }));

   return (
      <Collapsible
         open={isPlayerPivot || filtersOpen}
         onOpenChange={(open) => {
            setFiltersOpen(open);
            saveStorage({ filtersOpen: String(open) });
         }}
      >
         <div className="flex flex-col gap-3">
            {!isPlayerPivot && (
               <div className="flex items-center gap-2 md:gap-3">
                  {showPagination && (
                     <PaginationArrow direction="left" page={currentPage - 1} disabled={currentPage <= 1} getPageLocation={getPageLocation} />
                  )}

                  <div className="relative min-w-0 flex-1">
                     <DebouncedSearchInput
                        id="ranking-search"
                        initialValue={currentSearch ?? ''}
                        placeholder={t('common.searchPlaceholder')}
                        clearLabel={t('common.clearSearch')}
                        srLabel={t('rankings.searchPlayers')}
                        onSearchAction={(value) => navigate({ search: value })}
                     />

                     <Tooltip>
                        <CollapsibleTrigger
                           render={
                              <TooltipTrigger
                                 render={
                                    <Button
                                       type="button"
                                       variant="filter"
                                       size={hasActiveFilters ? 'xs' : 'icon-xs'}
                                       pill
                                       data-state={hasActiveFilters ? 'active' : undefined}
                                       aria-label={filtersOpen ? t('common.hideFilters') : t('common.showFilters')}
                                       className={cn('absolute -bottom-2.5 left-1/2 z-10 h-5 -translate-x-1/2', hasActiveFilters ? 'w-auto' : 'w-8')}
                                    />
                                 }
                              />
                           }
                        >
                           <FaChevronDown className={cn('size-2.5 transition-transform', filtersOpen && 'rotate-180')} aria-hidden="true" />
                           {hasActiveFilters && <span className="text-3xs leading-none">({activeFilterCount})</span>}
                        </CollapsibleTrigger>
                        <TooltipContent>{t('common.filters')}</TooltipContent>
                     </Tooltip>
                  </div>

                  {showPagination && (
                     <PaginationArrow
                        direction="right"
                        page={currentPage + 1}
                        disabled={currentPage >= totalPages}
                        getPageLocation={getPageLocation}
                     />
                  )}
               </div>
            )}

            <CollapsibleContent className="overflow-hidden">
               <div className="flex flex-col items-center justify-center gap-2 pt-1 sm:flex-row sm:flex-wrap sm:gap-1.5">
                  {user && (
                     <div className="flex items-center justify-center gap-1.5">
                        <QuickFilterButton
                           label={t('common.global')}
                           active={globalActive}
                           {...preloadHandlers(globalUpdates)}
                           onClick={handleGlobalToggle}
                        >
                           <FaGlobe className="size-2.5 sm:size-3" />
                        </QuickFilterButton>
                        <QuickFilterButton
                           label={t('common.aroundMe')}
                           active={isPlayerPivot}
                           {...preloadHandlers(getPivotUpdates('player'))}
                           onClick={() => handlePivotToggle('player')}
                        >
                           <FaUser className="size-2.5 sm:size-3" />
                        </QuickFilterButton>
                        <QuickFilterButton
                           label={t('common.friends')}
                           active={currentPivot === 'friends'}
                           {...preloadHandlers(getPivotUpdates('friends'))}
                           onClick={() => handlePivotToggle('friends')}
                        >
                           <FaUserFriends className="size-2.5 sm:size-3" />
                        </QuickFilterButton>
                        {userCountry && (
                           <QuickFilterButton
                              label={t('common.country')}
                              active={userCountryActive}
                              {...preloadHandlers(countryUpdates)}
                              onClick={handleCountryToggle}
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
                  )}

                  {user && <Separator orientation="vertical" variant="gradient" size="toolbar" className="mx-1 hidden sm:block" />}

                  <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5">
                     <FilterPill
                        className="cursor-pointer"
                        active={includeInactive}
                        {...preloadHandlers({ includeInactive: includeInactive ? undefined : 'true' })}
                        onClick={() => navigate({ includeInactive: includeInactive ? undefined : 'true' })}
                     >
                        {t('common.includeInactive')}
                     </FilterPill>

                     {liveAvailable ? (
                        <FilterPill
                           className="cursor-pointer"
                           active={live}
                           icon={FaBroadcastTower}
                           {...preloadHandlers({ live: live ? undefined : 'true' })}
                           onClick={() => navigate({ live: live ? undefined : 'true' })}
                        >
                           {t('rankings.live')}
                        </FilterPill>
                     ) : (
                        <Tooltip>
                           <TooltipTrigger render={<span className="inline-flex" tabIndex={0} />}>
                              <FilterPill disabled>
                                 {livePlayers === 'loading' ? (
                                    <Icons.spinner className="size-2.5 animate-spin sm:size-3" />
                                 ) : (
                                    <FaBroadcastTower className="size-2.5 sm:size-3" />
                                 )}
                                 {t('rankings.live')}
                              </FilterPill>
                           </TooltipTrigger>
                           <TooltipContent>{livePlayers === 'loading' ? t('rankings.liveLoading') : t('rankings.liveUnavailable')}</TooltipContent>
                        </Tooltip>
                     )}

                     <CountryRegionFilter value={currentCountries} onChangeAction={(value) => navigate({ countries: value })} />

                     {hasActiveFilters && (
                        <FilterPill
                           className="cursor-pointer"
                           icon={FaTimes}
                           onMouseEnter={preloadClearAll}
                           onFocus={preloadClearAll}
                           onMouseLeave={cancelPreload}
                           onBlur={cancelPreload}
                           onClick={handleClearAll}
                        >
                           {t('common.clear')}
                        </FilterPill>
                     )}
                  </div>
               </div>
            </CollapsibleContent>
         </div>
      </Collapsible>
   );
}

interface QuickFilterButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
   label: string;
   active: boolean;
   children: ReactNode;
}

function QuickFilterButton({ label, active, children, ...props }: QuickFilterButtonProps) {
   return (
      <Tooltip>
         <TooltipTrigger
            render={
               <Button
                  type="button"
                  variant="filter"
                  size="icon-sm"
                  pill
                  data-state={active ? 'active' : undefined}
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
