'use client';

import { type CSSProperties, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { Result } from 'better-result';
import { ChevronRight, ExternalLink, Loader2, Search, Users, X } from 'lucide-react';
import { FaMap } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Kbd } from '@/components/ui/kbd';
import { Separator } from '@/components/ui/separator';

import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { getDisplayLeaderboards } from '@/modules/maps/map-leaderboards';
import { MapDifficultyChip } from '@/modules/maps/shared/map-difficulty-chip';
import { isMapSearchReady, MIN_TEXT_MAP_SEARCH_LENGTH } from '@/modules/maps/shared/map-search';
import { PlayerListLivePresenceIndicator, PlayerLivePresenceProvider } from '@/modules/player/profile/player-live-presence-indicator';
import { PlayerAvatar } from '@/modules/player/shared/player-avatar';
import { useOmniSearch } from '@/modules/search/search-provider';
import { api } from '@/shared/api/ApiInstance';
import type { MapControllerGetMapListingsDataItem, PlayerControllerGetPlayersDataItem } from '@/shared/api/generated/ApiParams';
import { CountryImage } from '@/shared/components/country-image';
import { FadeInImage } from '@/shared/components/fade-in-image';
import { Time } from '@/shared/components/time';
import { cn, formatNumber } from '@/shared/format/helpers';
import { getHighestStatus, getPlayerRoleStyleAndTitle, getStatusAccentClass } from '@/shared/format/styling';
import { apiResult } from '@/shared/result/api';

const DEBOUNCE_MS = 300;
const RESULTS_LIMIT = 6;

type SearchResults = {
   players: PlayerControllerGetPlayersDataItem[];
   maps: MapControllerGetMapListingsDataItem[];
};

type NavigableItem = { type: 'player'; id: string } | { type: 'map'; id: number };
type SearchViewState = 'hint' | 'searching' | 'empty' | 'results';

const SAFE_AREA_STYLE: CSSProperties & { '--safe-top': string; '--safe-bottom': string } = {
   '--safe-top': 'env(safe-area-inset-top, 0px)',
   '--safe-bottom': 'env(safe-area-inset-bottom, 0px)'
};

const EMPTY_RESULTS: SearchResults = { players: [], maps: [] };

// only reads open/setOpen so Dialog/Presence stay stable while typing in OmniSearchBody
export function OmniSearch() {
   const { open, setOpen } = useOmniSearch();
   const t = useTranslations();
   const [mounted, setMounted] = useState(false);

   useEffect(() => {
      setMounted(true);
   }, []);

   // defer dialog mount to client
   if (!mounted) {
      return null;
   }

   return (
      <Dialog open={open} onOpenChange={setOpen}>
         <DialogContent
            size="flush"
            className="top-0 left-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col sm:top-[12%] sm:left-1/2 sm:h-auto sm:max-w-xl sm:-translate-x-1/2"
            showCloseButton={false}
         >
            <DialogHeader className="sr-only">
               <DialogTitle>{t('search.title')}</DialogTitle>
               <DialogDescription>{t('search.description')}</DialogDescription>
            </DialogHeader>
            <OmniSearchBody />
         </DialogContent>
      </Dialog>
   );
}

function OmniSearchBody() {
   const { open, setOpen, initialQuery, clearInitialQuery } = useOmniSearch();
   const router = useRouter();
   const t = useTranslations();
   const inputRef = useRef<HTMLInputElement>(null);
   const listRef = useRef<HTMLDivElement>(null);

   const [query, setQuery] = useState('');
   const [debouncedQuery, setDebouncedQuery] = useState('');
   const [focusIndex, setFocusIndex] = useState(0);
   const [playersCollapsed, setPlayersCollapsed] = useState(false);
   const [mapsCollapsed, setMapsCollapsed] = useState(false);

   const debouncedQueryUpdate = useDebouncedCallback((value: string) => setDebouncedQuery(value), DEBOUNCE_MS);

   const trimmedQuery = debouncedQuery.trim();
   const playerSearchEnabled = open && trimmedQuery.length >= MIN_TEXT_MAP_SEARCH_LENGTH;
   const mapSearchEnabled = open && isMapSearchReady(trimmedQuery);
   const searchEnabled = playerSearchEnabled || mapSearchEnabled;

   const {
      data: queryData = EMPTY_RESULTS,
      isFetching: loading,
      isPlaceholderData
   } = useQuery({
      queryKey: ['omniSearch', trimmedQuery],
      queryFn: async ({ signal }) => {
         const [playersResult, mapsResult] = await Promise.all([
            playerSearchEnabled ? apiResult(api.player.playerControllerGetPlayers({ search: trimmedQuery, limit: RESULTS_LIMIT }, { signal })) : null,
            mapSearchEnabled
               ? apiResult(
                    api.map.mapControllerGetMapListings(
                       { search: trimmedQuery, limit: RESULTS_LIMIT, sortBy: 'totalScores', sortDirection: 'desc' },
                       { signal }
                    )
                 )
               : null
         ]);

         return {
            players: playersResult ? Result.match(playersResult, { ok: (response) => response.data.data ?? [], err: () => [] }) : [],
            maps: mapsResult ? Result.match(mapsResult, { ok: (response) => response.data.data ?? [], err: () => [] }) : []
         };
      },
      enabled: searchEnabled,
      staleTime: 30 * 1000,
      placeholderData: keepPreviousData
   });

   const results = searchEnabled ? queryData : EMPTY_RESULTS;

   // lock clicks on stale placeholder rows during refetch to prevent misclicks on layout shift;
   // ref keeps row handlers stable across memoized rows
   const resultsLockedRef = useRef(false);
   resultsLockedRef.current = isPlaceholderData && searchEnabled;

   const inputReady = query.trim().length >= MIN_TEXT_MAP_SEARCH_LENGTH || isMapSearchReady(query);
   const isSearchPending = inputReady && (loading || query.trim() !== trimmedQuery);
   const viewState = getSearchViewState({
      hasResults: results.players.length > 0 || results.maps.length > 0,
      hasSearched: searchEnabled && !loading,
      inputReady,
      isSearchPending
   });

   const navigableItems = useMemo<NavigableItem[]>(() => {
      const items: NavigableItem[] = [];
      if (!playersCollapsed) {
         for (const player of results.players) items.push({ type: 'player', id: player.id });
      }
      if (!mapsCollapsed) {
         for (const map of results.maps) items.push({ type: 'map', id: map.id });
      }
      return items;
   }, [results, playersCollapsed, mapsCollapsed]);

   const activeFocusIndex = navigableItems.length === 0 ? 0 : Math.min(focusIndex, navigableItems.length - 1);

   useEffect(() => {
      if (!open) {
         setQuery('');
         debouncedQueryUpdate.cancel();
         setDebouncedQuery('');
         setFocusIndex(0);
         setPlayersCollapsed(false);
         setMapsCollapsed(false);
         return;
      }
      if (!initialQuery) return;

      setQuery(initialQuery);
      debouncedQueryUpdate.cancel();
      setDebouncedQuery(initialQuery);
      clearInitialQuery();
   }, [open, initialQuery, clearInitialQuery, debouncedQueryUpdate]);

   useEffect(() => {
      if (!open) return;
      const frame = requestAnimationFrame(() => inputRef.current?.focus());
      return () => cancelAnimationFrame(frame);
   }, [open]);

   const navigateToPlayer = useCallback(
      (playerId: string) => {
         setOpen(false);
         void router.navigate({ to: '/u/$playerId', params: { playerId } });
      },
      [setOpen, router]
   );

   const navigateToMap = useCallback(
      (mapId: number) => {
         setOpen(false);
         void router.navigate({ to: '/map/$id', params: { id: mapId }, search: { page: 1 } });
      },
      [setOpen, router]
   );

   const handleSelectPlayer = useCallback(
      (playerId: string) => {
         if (resultsLockedRef.current) return;
         navigateToPlayer(playerId);
      },
      [navigateToPlayer]
   );

   const handleSelectMap = useCallback(
      (mapId: number) => {
         if (resultsLockedRef.current) return;
         navigateToMap(mapId);
      },
      [navigateToMap]
   );

   const handleFocusItem = useCallback((index: number) => setFocusIndex(index), []);
   const handleClose = useCallback(() => setOpen(false), [setOpen]);

   function scrollToFocused(index: number, count: number) {
      const container = listRef.current;
      if (!container) return;

      if (index === 0) {
         container.scrollTo({ top: 0, behavior: 'smooth' });
         return;
      }
      if (index === count - 1) {
         container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
         return;
      }

      container.querySelector('[data-focused="true"]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
   }

   function handleInputChange(value: string) {
      setQuery(value);
      setFocusIndex(0);
      debouncedQueryUpdate.run(value);
   }

   function handleKeyDown(e: React.KeyboardEvent) {
      const count = navigableItems.length;

      switch (e.key) {
         case 'ArrowDown': {
            e.preventDefault();
            const next = (activeFocusIndex + 1) % Math.max(count, 1);
            setFocusIndex(next);
            requestAnimationFrame(() => scrollToFocused(next, count));
            break;
         }
         case 'ArrowUp': {
            e.preventDefault();
            const next = (activeFocusIndex - 1 + Math.max(count, 1)) % Math.max(count, 1);
            setFocusIndex(next);
            requestAnimationFrame(() => scrollToFocused(next, count));
            break;
         }
         case 'Enter': {
            e.preventDefault();
            const item = navigableItems[activeFocusIndex];
            if (!item) break;
            if (item.type === 'player') navigateToPlayer(item.id);
            else navigateToMap(item.id);
            break;
         }
         case '1': {
            if (!e.metaKey && !e.ctrlKey) break;
            e.preventDefault();
            setPlayersCollapsed((prev) => !prev);
            break;
         }
         case '2': {
            if (!e.metaKey && !e.ctrlKey) break;
            e.preventDefault();
            setMapsCollapsed((prev) => !prev);
            break;
         }
      }
   }

   let currentIndex = 0;

   return (
      <div className="flex min-h-0 flex-1 flex-col pt-(--safe-top) pb-(--safe-bottom)" style={SAFE_AREA_STYLE}>
         <div className="flex items-center gap-3 px-4 py-3">
            <SearchLeadingIcon loading={loading} />
            <Input
               ref={inputRef}
               type="text"
               variant="bare"
               placeholder={t('search.placeholder')}
               value={query}
               onChange={(e) => handleInputChange(e.target.value)}
               onKeyDown={handleKeyDown}
               className="flex-1"
               autoComplete="off"
               spellCheck={false}
            />
            <SearchTrailingControls onClose={handleClose} />
         </div>
         <Separator />

         <div ref={listRef} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto sm:max-h-[min(60vh,500px)] sm:flex-none">
            {viewState === 'hint' && <div className="text-muted-foreground py-12 text-center text-sm">{t('search.minChars')}</div>}

            {viewState === 'empty' && <div className="text-muted-foreground py-12 text-center text-sm">{t('search.noResults')}</div>}

            {viewState === 'searching' && (
               <div className="text-muted-foreground flex items-center justify-center gap-2 py-12 text-sm">
                  <Loader2 className="size-4 animate-spin" />
                  {t('search.searching')}
               </div>
            )}

            {viewState === 'results' && results.players.length > 0 && (
               <PlayerLivePresenceProvider enabled={!playersCollapsed}>
                  <div>
                     <SectionHeader
                        collapsed={playersCollapsed}
                        onToggle={() => setPlayersCollapsed((prev) => !prev)}
                        icon={<Users className="text-muted-foreground size-3.5" />}
                        label={t('search.players')}
                        count={results.players.length}
                        kbd="⌘1"
                        onNavigate={() => {
                           setOpen(false);
                           void router.navigate({ to: '/rankings', search: { page: 1, search: query.trim() } });
                        }}
                        navigateTitle={t('search.viewAllRankings')}
                     />
                     {!playersCollapsed &&
                        results.players.map((player) => {
                           const itemIndex = currentIndex++;
                           return (
                              <PlayerResult
                                 key={player.id}
                                 player={player}
                                 focused={activeFocusIndex === itemIndex}
                                 itemIndex={itemIndex}
                                 onSelect={handleSelectPlayer}
                                 onFocus={handleFocusItem}
                              />
                           );
                        })}
                  </div>
               </PlayerLivePresenceProvider>
            )}

            {viewState === 'results' && results.maps.length > 0 && (
               <div>
                  <SectionHeader
                     collapsed={mapsCollapsed}
                     onToggle={() => setMapsCollapsed((prev) => !prev)}
                     icon={<FaMap className="text-muted-foreground size-3 fill-current" />}
                     label={t('nav.maps')}
                     count={results.maps.length}
                     kbd="⌘2"
                     onNavigate={() => {
                        setOpen(false);
                        void router.navigate({ to: '/maps', search: { search: query.trim() } });
                     }}
                     navigateTitle={t('search.viewAllMaps')}
                  />
                  {!mapsCollapsed &&
                     results.maps.map((map) => {
                        const itemIndex = currentIndex++;
                        return (
                           <MapResult
                              key={map.id}
                              map={map}
                              focused={activeFocusIndex === itemIndex}
                              itemIndex={itemIndex}
                              onSelect={handleSelectMap}
                              onFocus={handleFocusItem}
                           />
                        );
                     })}
               </div>
            )}
         </div>

         {viewState === 'results' && (
            <>
               <Separator />
               <div className="text-muted-foreground hidden items-center gap-3 px-4 py-2 text-xs sm:flex">
                  <span className="flex items-center gap-1">
                     <Kbd size="sm">↑↓</Kbd> {t('search.navigate')}
                  </span>
                  <span className="flex items-center gap-1">
                     <Kbd size="sm">↵</Kbd> {t('search.select')}
                  </span>
                  <span className="flex items-center gap-1">
                     <Kbd size="sm">esc</Kbd> {t('search.close')}
                  </span>
               </div>
            </>
         )}
      </div>
   );
}

function getSearchViewState({
   hasResults,
   hasSearched,
   inputReady,
   isSearchPending
}: {
   hasResults: boolean;
   hasSearched: boolean;
   inputReady: boolean;
   isSearchPending: boolean;
}): SearchViewState {
   if (hasResults) return 'results';
   if (isSearchPending) return 'searching';
   if (hasSearched) return 'empty';
   if (!inputReady) return 'hint';
   return 'searching';
}

const SearchLeadingIcon = memo(function SearchLeadingIcon({ loading }: { loading: boolean }) {
   return loading ? (
      <Loader2 className="text-muted-foreground size-5 shrink-0 animate-spin" />
   ) : (
      <Search className="text-muted-foreground size-5 shrink-0" />
   );
});

const SearchTrailingControls = memo(function SearchTrailingControls({ onClose }: { onClose: () => void }) {
   return (
      <>
         <Kbd className="hidden sm:inline-flex">Esc</Kbd>
         <Button variant="bare" size="icon-xs" onClick={onClose} className="sm:hidden">
            <X data-icon className="size-5" />
         </Button>
      </>
   );
});

function SectionHeader({
   collapsed,
   onToggle,
   icon,
   label,
   count,
   kbd,
   onNavigate,
   navigateTitle
}: {
   collapsed: boolean;
   onToggle: () => void;
   icon: React.ReactNode;
   label: string;
   count: number;
   kbd: string;
   onNavigate: () => void;
   navigateTitle: string;
}) {
   return (
      <div
         role="button"
         tabIndex={0}
         onClick={onToggle}
         onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
               e.preventDefault();
               onToggle();
            }
         }}
         className="bg-background hover:bg-accent/50 sticky top-0 z-10 flex w-full cursor-pointer items-center gap-2 border-b px-4 py-2"
      >
         <ChevronRight className={cn('text-muted-foreground size-3.5 transition-transform', !collapsed && 'rotate-90')} />
         {icon}
         <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">{label}</span>
         <span className="text-muted-foreground/70 text-xs">({count})</span>

         <div className="ml-auto flex items-center gap-1.5">
            <Kbd className="hidden sm:inline-flex">
               <span className="text-3xs">{kbd}</span>
            </Kbd>
            <Button
               variant="ghost"
               size="icon-xs"
               onClick={(e) => {
                  e.stopPropagation();
                  onNavigate();
               }}
               className="cursor-pointer"
               title={navigateTitle}
            >
               <ExternalLink data-icon className="size-3" />
            </Button>
         </div>
      </div>
   );
}

const PlayerResult = memo(function PlayerResult({
   player,
   focused,
   itemIndex,
   onSelect,
   onFocus
}: {
   player: PlayerControllerGetPlayersDataItem;
   focused: boolean;
   itemIndex: number;
   onSelect: (playerId: string) => void;
   onFocus: (index: number) => void;
}) {
   return (
      <div
         data-focused={focused}
         onClick={() => onSelect(player.id)}
         onMouseEnter={() => onFocus(itemIndex)}
         className={cn('flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors', focused ? 'bg-accent' : 'hover:bg-accent/50')}
      >
         <span className="relative inline-flex shrink-0">
            <PlayerAvatar
               src={player.avatar}
               version={player.avatarVersion}
               alt={player.name}
               width={32}
               height={32}
               className="h-8 w-8 shrink-0 rounded-full"
            />
            <PlayerListLivePresenceIndicator playerId={player.id} className="absolute -bottom-0.5 left-[70%] z-10" />
         </span>
         <div className="flex min-w-0 flex-1 items-center gap-2">
            <CountryImage country={player.country} size={18} className="shrink-0" />
            <span className={cn('min-w-0 truncate text-sm font-medium', getPlayerRoleStyleAndTitle(player)[0])}>{player.name}</span>
         </div>
         <span className="text-muted-foreground shrink-0 text-xs font-medium tabular-nums">#{formatNumber(player.stats.rank)}</span>
         {focused && (
            <Kbd size="sm" className="hidden sm:inline-flex">
               ↵
            </Kbd>
         )}
      </div>
   );
});

const MapResult = memo(function MapResult({
   map,
   focused,
   itemIndex,
   onSelect,
   onFocus
}: {
   map: MapControllerGetMapListingsDataItem;
   focused: boolean;
   itemIndex: number;
   onSelect: (mapId: number) => void;
   onFocus: (index: number) => void;
}) {
   const tc = useTranslations();
   const displayLeaderboards = getDisplayLeaderboards(map.leaderboards);
   const status = getHighestStatus(displayLeaderboards);
   const [expandedChipId, setExpandedChipId] = useState<number | null>(() => displayLeaderboards.at(-1)?.id ?? null);

   return (
      <div
         data-focused={focused}
         onClick={() => onSelect(map.id)}
         onMouseEnter={() => onFocus(itemIndex)}
         className={cn(
            'relative flex cursor-pointer items-center gap-3 overflow-hidden px-4 py-2.5 transition-colors',
            focused ? 'bg-accent' : 'hover:bg-accent/50'
         )}
      >
         <div className={cn('absolute top-0 bottom-0 left-0 w-0.75', getStatusAccentClass(status))} />

         <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md shadow-sm">
            <FadeInImage src={map.coverUrl} alt={map.songName} fill className="object-cover" sizes="48px" />
         </div>

         <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex items-baseline gap-1.5">
               <span className="text-foreground truncate text-sm font-bold">{map.songName}</span>
               <span className="text-muted-foreground shrink-0 truncate text-xs">
                  {tc('common.by')} {map.songAuthorName}
               </span>
            </div>
            <div className="text-muted-foreground truncate text-xs">
               {tc('common.mappedBy')} {map.levelAuthorName} &middot; <Time date={map.createdAt} short />
            </div>
            <div className="mt-0.5 flex flex-nowrap items-center gap-1">
               {displayLeaderboards.map((lb) => (
                  <MapDifficultyChip
                     key={lb.id}
                     mapId={map.id}
                     leaderboard={lb}
                     isExpanded={expandedChipId === lb.id}
                     onExpandAction={() => setExpandedChipId(lb.id)}
                  />
               ))}
            </div>
         </div>

         {focused && (
            <Kbd size="sm" className="hidden shrink-0 sm:inline-flex">
               ↵
            </Kbd>
         )}
      </div>
   );
});
