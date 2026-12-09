'use client';

import { useCallback, useEffect, useRef, useTransition } from 'react';

import { useRouter } from '@tanstack/react-router';
import type { IconType } from 'react-icons';
import { FaBullseye, FaGlobe, FaPlay, FaSortAmountDown, FaSortAmountUp, FaStar, FaTrophy } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { cardSurfaceVariants } from '@/components/ui/card';

import { PlayerListLivePresenceIndicator } from '@/modules/player/profile/player-live-presence-indicator';
import { PlayerAvatar } from '@/modules/player/shared/player-avatar';
import { PlayerLink } from '@/modules/player/shared/player-link';
import { WeeklyRankChange } from '@/modules/player/shared/weekly-rank-change';
import type {
   PlayerControllerGetPlayersDataItem,
   PlayerControllerGetPlayersPivot,
   PlayerControllerGetPlayersSort,
   PlayerControllerGetPlayersSortDirection
} from '@/shared/api/generated/ApiParams';
import { CountryImage } from '@/shared/components/country-image';
import { FilterPill } from '@/shared/components/filter-pill';
import { NAV_CARD_ABOVE_OVERLAY, NAV_CARD_PRESS, NavCardChevron, NavCardOverlay } from '@/shared/components/nav-card';
import type { CountryRegionFilterValue } from '@/shared/country-region';
import { cn, formatAccuracy, formatNumber, formatPP } from '@/shared/format/helpers';
import { useDesktopLayout } from '@/shared/ui-adjacent/viewport';
import { navigateToRoute, type RouteLocationBuilder } from '@/shared/url-state/route-location';
import type { SearchParamsRecord } from '@/shared/url-state/search-params';
import { updateSearchParams } from '@/shared/url-state/update-search-params';
import { useRouteHrefPreload } from '@/shared/url-state/use-route-href-preload';

const PAGE_SIZE = 50;

function defaultSortDirection(field: PlayerControllerGetPlayersSort): PlayerControllerGetPlayersSortDirection {
   return field === 'rank' || field === 'countryRank' ? 'asc' : 'desc';
}

interface SortableColumn {
   sortField: PlayerControllerGetPlayersSort;
   icon: IconType;
   shortLabel: 'common.pp' | 'rankings.plays' | 'rankings.ranked' | 'rankings.acc';
   fullLabel: 'common.pp' | 'rankings.totalPlayCount' | 'rankings.rankedPlayCount' | 'rankings.averageRankedAccuracy';
}

const SORTABLE_COLUMNS: SortableColumn[] = [
   { sortField: 'totalPP', icon: FaStar, shortLabel: 'common.pp', fullLabel: 'common.pp' },
   { sortField: 'totalSubmittedPlays', icon: FaPlay, shortLabel: 'rankings.plays', fullLabel: 'rankings.totalPlayCount' },
   { sortField: 'totalPlayedRankedLeaderboards', icon: FaTrophy, shortLabel: 'rankings.ranked', fullLabel: 'rankings.rankedPlayCount' },
   { sortField: 'averageAccuracy', icon: FaBullseye, shortLabel: 'rankings.acc', fullLabel: 'rankings.averageRankedAccuracy' }
];

export type RankingsSearch = SearchParamsRecord & {
   page?: number;
   search?: string;
   countries?: CountryRegionFilterValue;
   sort?: PlayerControllerGetPlayersSort;
   sortDirection?: PlayerControllerGetPlayersSortDirection;
   pivot?: PlayerControllerGetPlayersPivot;
   includeInactive?: 'true' | 'false';
   live?: 'true' | 'false';
   highlight?: string;
};

interface RankingsTableProps<TLocation> {
   players: PlayerControllerGetPlayersDataItem[];
   countryFiltered: boolean;
   currentSort?: PlayerControllerGetPlayersSort;
   currentSortDirection?: PlayerControllerGetPlayersSortDirection;
   currentPage: number;
   currentPivot?: PlayerControllerGetPlayersPivot;
   highlight?: string;
   search: RankingsSearch;
   buildLocation: RouteLocationBuilder<RankingsSearch, TLocation>;
}

export function RankingsTable<TLocation>({
   players,
   countryFiltered,
   currentSort,
   currentSortDirection,
   currentPage,
   currentPivot,
   highlight,
   search,
   buildLocation
}: RankingsTableProps<TLocation>) {
   const router = useRouter();
   const t = useTranslations();
   const { schedulePreload, cancelPreload } = useRouteHrefPreload();
   const [isPending, startTransition] = useTransition();
   const desktop = useDesktopLayout('lg');

   const getSortLocation = useCallback(
      (field: PlayerControllerGetPlayersSort) => {
         const isCurrentField = currentSort === field || (!currentSort && field === 'totalPP');
         const defaultDir = defaultSortDirection(field);
         const currentDir = currentSortDirection ?? defaultDir;
         const sortDirection = isCurrentField && currentDir === 'desc' ? 'asc' : defaultDir;
         const updates: Partial<RankingsSearch> =
            field === 'totalPP' && sortDirection === 'desc' ? { sort: undefined, sortDirection: undefined } : { sort: field, sortDirection };

         return buildLocation(updateSearchParams(search, updates, ['page']));
      },
      [buildLocation, search, currentSort, currentSortDirection]
   );

   const handleSort = useCallback(
      (field: PlayerControllerGetPlayersSort) => {
         startTransition(() => navigateToRoute(router, getSortLocation(field)));
      },
      [getSortLocation, router]
   );

   const isPlayerPivot = currentPivot === 'player';
   const activeField = currentSort ?? 'totalPP';
   const activeDirection = currentSortDirection ?? defaultSortDirection(activeField);
   const isDefaultSort = !currentSort || currentSort === 'totalPP';
   const SortArrow = activeDirection === 'desc' ? FaSortAmountDown : FaSortAmountUp;
   const sharedProps = { countryFiltered, isDefaultSort, highlight };

   return (
      <div id="rankings" className="scroll-mt-20">
         {!desktop && (
            <div className="lg:hidden">
               {!isPlayerPivot && (
                  <div className={cn('flex flex-wrap justify-center gap-1.5 pb-3', isPending && 'pointer-events-none opacity-50')}>
                     {SORTABLE_COLUMNS.map((col) => {
                        const isActive = activeField === col.sortField;
                        return (
                           <FilterPill
                              className="cursor-pointer"
                              key={col.sortField}
                              active={isActive}
                              icon={col.icon}
                              onMouseEnter={() => schedulePreload(getSortLocation(col.sortField))}
                              onFocus={() => schedulePreload(getSortLocation(col.sortField))}
                              onMouseLeave={cancelPreload}
                              onBlur={cancelPreload}
                              onClick={() => handleSort(col.sortField)}
                           >
                              {t(col.shortLabel)}
                              {isActive && <SortArrow className="size-2.5" />}
                           </FilterPill>
                        );
                     })}
                  </div>
               )}

               <div className="flex flex-col gap-1.5">
                  {players.map((player, index) => (
                     <RankingCard
                        key={player.id}
                        player={player}
                        {...sharedProps}
                        listPosition={(currentPage - 1) * PAGE_SIZE + index + 1}
                        showLivePresence
                     />
                  ))}
               </div>
            </div>
         )}

         {desktop && (
            <div className="hidden lg:block">
               <div className="relative w-full overflow-x-auto">
                  <table className="w-full caption-bottom border-separate border-spacing-y-1.5 text-center text-sm whitespace-nowrap">
                     <thead>
                        <tr className="after:from-border/60 relative after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-linear-to-l after:to-transparent">
                           <th className="px-3 py-2.5 text-center align-middle" />
                           <th className="px-3 py-2.5 text-center align-middle" />
                           {SORTABLE_COLUMNS.map((col) => {
                              const isActive = activeField === col.sortField;
                              return (
                                 <th
                                    key={col.sortField}
                                    className={cn(
                                       'px-4 py-2.5 text-center align-middle text-xs font-medium tracking-wide whitespace-nowrap transition-colors select-none',
                                       isPlayerPivot
                                          ? 'text-muted-foreground'
                                          : cn('hover:text-foreground cursor-pointer', isActive ? 'text-foreground' : 'text-muted-foreground'),
                                       isPending && !isPlayerPivot && 'pointer-events-none opacity-50'
                                    )}
                                    onClick={isPlayerPivot ? undefined : () => handleSort(col.sortField)}
                                    onMouseEnter={isPlayerPivot ? undefined : () => schedulePreload(getSortLocation(col.sortField))}
                                    onFocus={isPlayerPivot ? undefined : () => schedulePreload(getSortLocation(col.sortField))}
                                    onMouseLeave={isPlayerPivot ? undefined : cancelPreload}
                                    onBlur={isPlayerPivot ? undefined : cancelPreload}
                                 >
                                    <span className="inline-flex items-center gap-1.5">
                                       <col.icon className="size-3" />
                                       {t(col.fullLabel)}
                                       {isActive && !isPlayerPivot && <SortArrow className="size-3" />}
                                    </span>
                                 </th>
                              );
                           })}
                        </tr>
                     </thead>
                     <tbody>
                        {players.map((player, index) => (
                           <RankingRow
                              key={player.id}
                              player={player}
                              {...sharedProps}
                              listPosition={(currentPage - 1) * PAGE_SIZE + index + 1}
                              showLivePresence
                           />
                        ))}
                     </tbody>
                  </table>
               </div>
            </div>
         )}
      </div>
   );
}

interface RankingItemProps {
   player: PlayerControllerGetPlayersDataItem;
   countryFiltered: boolean;
   isDefaultSort: boolean;
   listPosition: number;
   highlight?: string;
   variant?: 'default' | 'summary';
   className?: string;
   avatarPriority?: boolean;
   showLivePresence?: boolean;
   showRankChange?: boolean;
}

export function RankingCard({
   player,
   countryFiltered,
   isDefaultSort,
   listPosition,
   highlight,
   variant = 'default',
   className,
   avatarPriority,
   showLivePresence
}: RankingItemProps) {
   const router = useRouter();
   const isHighlighted = highlight === player.id;
   const ref = useScrollIntoView<HTMLDivElement>(isHighlighted);

   return (
      <div
         ref={ref}
         className={cn(
            NAV_CARD_PRESS,
            'transition-interactive group relative flex cursor-pointer flex-col px-3',
            variant === 'summary'
               ? cn(cardSurfaceVariants.settings, 'py-2 hover:border-primary/35')
               : 'bg-secondary/40 gap-1.5 rounded-lg border py-2.5 hover:border-primary/35',
            player.inactive && 'opacity-60',
            isHighlighted && 'border-primary ring-primary/40 ring-1',
            className
         )}
         onClick={() => router.navigate({ to: '/u/$playerId', params: { playerId: player.id } })}
      >
         <NavCardOverlay location={{ to: '/u/$playerId', params: { playerId: player.id } }} />
         {variant === 'summary' ? (
            <RankingCardSummary
               player={player}
               countryFiltered={countryFiltered}
               isDefaultSort={isDefaultSort}
               listPosition={listPosition}
               avatarPriority={avatarPriority}
               showLivePresence={showLivePresence}
            />
         ) : (
            <RankingCardDefault
               player={player}
               countryFiltered={countryFiltered}
               isDefaultSort={isDefaultSort}
               listPosition={listPosition}
               showLivePresence={showLivePresence}
            />
         )}
      </div>
   );
}

function RankingCardDefault({ player, countryFiltered, isDefaultSort, listPosition, showLivePresence }: RankingItemProps) {
   const stats = player.stats;

   return (
      <div className="flex items-center gap-2">
         <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-center gap-2">
               <RankingCardRank player={player} countryFiltered={countryFiltered} isDefaultSort={isDefaultSort} listPosition={listPosition} />
               <div className={cn('min-w-0 flex-1', NAV_CARD_ABOVE_OVERLAY)}>
                  <PlayerLink withPFP player={player} isInactive={player.inactive} showLivePresence={showLivePresence} />
               </div>
            </div>

            <div className="text-muted-foreground text-xs-plus flex flex-wrap items-center gap-x-3 gap-y-0.5 pl-1 md:text-xs">
               {[
                  { key: 'pp', Icon: FaStar, value: `${formatPP(stats.totalPP)}pp`, extra: 'font-semibold text-score-pp' },
                  { key: 'accuracy', Icon: FaBullseye, value: formatAccuracy(stats.averageAccuracy) },
                  { key: 'plays', Icon: FaPlay, value: formatNumber(stats.totalSubmittedPlays) },
                  { key: 'ranked-plays', Icon: FaTrophy, value: formatNumber(stats.totalPlayedRankedLeaderboards) }
               ].map(({ key, Icon, value, extra }) => (
                  <span key={key} className={cn('inline-flex items-center gap-1', extra)}>
                     <Icon className="size-2.5" />
                     {value}
                  </span>
               ))}
            </div>
         </div>
         <NavCardChevron />
      </div>
   );
}

function RankingCardSummary({ player, countryFiltered, isDefaultSort, listPosition, avatarPriority, showLivePresence }: RankingItemProps) {
   const stats = player.stats;

   return (
      <div className="flex items-center gap-2.5">
         <RankingCardRank
            player={player}
            countryFiltered={countryFiltered}
            isDefaultSort={isDefaultSort}
            listPosition={listPosition}
            showRankChange={false}
         />
         <span className="relative inline-flex shrink-0">
            <PlayerAvatar
               src={player.avatar}
               version={player.avatarVersion}
               alt={player.name}
               width={32}
               height={32}
               priority={avatarPriority}
               className={cn('rounded-full', player.inactive && 'opacity-50 grayscale')}
            />
            {showLivePresence && <PlayerListLivePresenceIndicator playerId={player.id} className="absolute -bottom-0.5 left-[70%] z-10" />}
         </span>
         <div className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2">
            <CountryImage country={player.country} className="row-span-2 shrink-0" />
            <div className="relative -top-px col-start-2 flex min-w-0 flex-col">
               <PlayerLink player={player} variant="inline" className={cn('truncate text-sm font-semibold', player.inactive && 'opacity-50')} />
               <span className="text-score-pp text-2xs inline-flex min-w-0 items-center gap-1 leading-tight font-semibold">
                  <FaStar className="size-2.5 shrink-0" />
                  <span className="truncate">{formatPP(stats.totalPP)}pp</span>
               </span>
            </div>
         </div>
         <NavCardChevron className="size-3.5" />
      </div>
   );
}

function RankingCardRank({ player, countryFiltered, isDefaultSort, listPosition, showRankChange = true }: RankingItemProps) {
   const stats = player.stats;

   return (
      <span className="text-muted-foreground shrink-0 text-sm tabular-nums">
         <RankCell
            isDefaultSort={isDefaultSort}
            countryFiltered={countryFiltered}
            listPosition={listPosition}
            globalRank={stats.rank}
            countryRank={stats.countryRank}
            rankChange={showRankChange ? stats.rankChange : null}
            country={player.country}
         />
      </span>
   );
}

function RankingRow({ player, countryFiltered, isDefaultSort, listPosition, highlight, showLivePresence }: RankingItemProps) {
   const stats = player.stats;
   const isHighlighted = highlight === player.id;
   const ref = useScrollIntoView<HTMLTableRowElement>(isHighlighted);

   return (
      <tr
         ref={ref}
         className={cn(
            '[&>td]:bg-secondary/40 transition-colors duration-500 ease-out',
            player.inactive && 'opacity-60',
            isHighlighted && '[&>td]:border-primary'
         )}
      >
         <td className="rounded-l-lg border-y border-l px-3 py-2.5 text-left align-middle whitespace-nowrap">
            <RankCell
               isDefaultSort={isDefaultSort}
               countryFiltered={countryFiltered}
               listPosition={listPosition}
               globalRank={stats.rank}
               countryRank={stats.countryRank}
               rankChange={stats.rankChange}
               country={player.country}
            />
         </td>
         <td className="max-w-50 border-y p-2 py-2.5 text-left align-middle font-semibold whitespace-nowrap">
            <div className="truncate">
               <PlayerLink withPFP player={player} isInactive={player.inactive} showLivePresence={showLivePresence} />
            </div>
         </td>
         <td className="text-score-pp border-y px-4 py-2.5 align-middle whitespace-nowrap">{formatPP(stats.totalPP)}pp</td>
         <td className="border-y px-4 py-2.5 align-middle whitespace-nowrap">{formatNumber(stats.totalSubmittedPlays)}</td>
         <td className="border-y px-4 py-2.5 align-middle whitespace-nowrap">{formatNumber(stats.totalPlayedRankedLeaderboards)}</td>
         <td className="rounded-r-lg border-y border-r px-4 py-2.5 align-middle whitespace-nowrap">{formatAccuracy(stats.averageAccuracy)}</td>
      </tr>
   );
}

interface RankCellProps {
   isDefaultSort: boolean;
   countryFiltered: boolean;
   listPosition: number;
   globalRank: number;
   countryRank: number;
   rankChange: number | null;
   country: string;
}

function RankCell({ isDefaultSort, countryFiltered, listPosition, globalRank, countryRank, rankChange, country }: RankCellProps) {
   if (isDefaultSort) {
      if (countryFiltered) {
         return (
            <span className="inline-flex items-center gap-1 tabular-nums">
               <span>#{formatNumber(listPosition)}</span>
               <span className="text-muted-foreground text-xs">(#{formatNumber(globalRank)})</span>
               <WeeklyRankChange change={rankChange} />
            </span>
         );
      }
      return (
         <span className="inline-flex items-center gap-1.5 tabular-nums">
            #{formatNumber(globalRank)}
            <WeeklyRankChange change={rankChange} />
         </span>
      );
   }

   return (
      <div className="flex items-center gap-2">
         <span className="tabular-nums">#{formatNumber(listPosition)}</span>
         <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
            {countryFiltered && (
               <span className="inline-flex items-center gap-0.5">
                  <CountryImage country={country} size={12} className="cursor-pointer" />
                  <span className="tabular-nums">#{formatNumber(countryRank)}</span>
               </span>
            )}
            <span className="inline-flex items-center gap-0.5">
               <FaGlobe className="size-2.5" />
               <span className="tabular-nums">#{formatNumber(globalRank)}</span>
               <WeeklyRankChange change={rankChange} />
            </span>
         </div>
      </div>
   );
}

function useScrollIntoView<T extends HTMLElement>(active: boolean) {
   const ref = useRef<T>(null);
   useEffect(() => {
      if (active) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
   }, [active]);
   return ref;
}
