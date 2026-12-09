'use client';

import type { ReactNode } from 'react';

import { getRouteApi } from '@tanstack/react-router';
import { FaChartBar, FaCheck, FaExchangeAlt, FaHourglassHalf, FaTimes, FaTrophy } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { MapLeaderboardFilters } from './map-leaderboard-filters';
import type {
   LeaderboardScores,
   LeaderboardSearchParams,
   MapLeaderboard,
   MapLeaderboardRouteName,
   MapLeaderboardTab,
   RankRequest
} from './map-leaderboard-view-types';
import { MapRankRequestDetails } from './map-rank-request-details';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { MapDifficultySelection } from '@/modules/maps/detail/map-difficulty-selection';
import { MapGameModeSelection } from '@/modules/maps/detail/map-game-mode-selection';
import { MapInsights } from '@/modules/maps/detail/map-insights/map-insights';
import { getRankRequestDisplayStatus } from '@/modules/rank-requests/lib/model';
import { LeaderboardScoresTable, type ScoredLeaderboard } from '@/modules/scores/leaderboard/leaderboard-scores-table';
import type { MapControllerGetMapByIdResponse } from '@/shared/api/generated/ApiParams';
import { Pagination } from '@/shared/components/pagination';
import { useHorizontalScrollFade } from '@/shared/components/use-horizontal-scroll-fade';
import { cn } from '@/shared/format/helpers';
import type { RouteLocationBuilder } from '@/shared/url-state/route-location';
import type { SearchParamsRecord } from '@/shared/url-state/search-params';
import { updateSearchParams } from '@/shared/url-state/update-search-params';

interface MapLeaderboardContentProps<TLocation> {
   mapInfo: MapControllerGetMapByIdResponse;
   routeName: MapLeaderboardRouteName;
   leaderboard: MapLeaderboard;
   leaderboardScores: LeaderboardScores;
   search: LeaderboardSearchParams;
   activeTab: MapLeaderboardTab;
   activeGameMode: string;
   hasMultipleGameModes: boolean;
   userPermissions: number;
   headerActions: ReactNode;
   buildLocation: RouteLocationBuilder<LeaderboardSearchParams, TLocation>;
   parseSearch: (search: SearchParamsRecord) => LeaderboardSearchParams | null;
}

const mapRoute = getRouteApi('/map/$id');
const mapDifficultyRoute = getRouteApi('/map/$id/difficulty/$leaderboardId');

const rankRequestStatusIcon = {
   APPROVED: { icon: FaCheck, className: 'bg-status-success' },
   PENDING: { icon: FaHourglassHalf, className: 'bg-score-pp' },
   QUALIFIED: { icon: FaHourglassHalf, className: 'bg-score-pp' },
   DENIED: { icon: FaTimes, className: 'bg-destructive' },
   REPLACED: { icon: FaExchangeAlt, className: 'bg-score-pp' }
};

export function MapLeaderboardContent<TLocation>({
   mapInfo,
   routeName,
   leaderboard,
   leaderboardScores,
   search,
   activeTab,
   activeGameMode,
   hasMultipleGameModes,
   userPermissions,
   headerActions,
   buildLocation,
   parseSearch
}: MapLeaderboardContentProps<TLocation>) {
   const t = useTranslations();
   const { scrollRef, fadeClassName } = useHorizontalScrollFade();
   const rankRequest = mapInfo.rankRequest;
   const isUnrank = rankRequest?.requestType === 'UNRANK';

   function getTabSearch(tab: MapLeaderboardTab) {
      return parseSearch(updateSearchParams(search, { tab: tab === 'leaderboard' ? undefined : tab }));
   }

   return (
      <div className="flex flex-col gap-3">
         <Separator variant="fade" className="md:hidden" />
         <div ref={scrollRef} className={cn('flex items-center gap-1 overflow-x-auto md:gap-1.5 md:overflow-visible', fadeClassName)}>
            <div className="shrink-0 md:order-1">
               <DifficultyToolbar
                  mapInfo={mapInfo}
                  activeLeaderboardId={leaderboard.id}
                  hasMultipleGameModes={hasMultipleGameModes}
                  activeGameMode={activeGameMode}
                  activeTab={activeTab}
                  search={search}
               />
            </div>
            <Separator orientation="vertical" variant="gradient" size="toolbar" className="hidden md:order-2 md:block" />
            <div className="text-muted-foreground flex w-fit shrink-0 flex-wrap items-center gap-1 bg-transparent md:order-3 md:w-auto md:justify-start md:gap-1.5">
               <MapTabLink
                  routeName={routeName}
                  mapId={mapInfo.id}
                  leaderboardId={leaderboard.id}
                  search={getTabSearch('leaderboard')}
                  active={activeTab === 'leaderboard'}
                  ariaLabel={t('map.leaderboard')}
               >
                  <FaTrophy className="size-2.5" />
                  <span className="hidden md:inline">{t('map.leaderboard')}</span>
               </MapTabLink>
               <MapTabLink
                  routeName={routeName}
                  mapId={mapInfo.id}
                  leaderboardId={leaderboard.id}
                  search={getTabSearch('insights')}
                  active={activeTab === 'insights'}
                  ariaLabel={t('map.insights')}
               >
                  <FaChartBar className="size-2.5" />
                  <span className="hidden md:inline">{t('map.insights')}</span>
               </MapTabLink>
               {rankRequest && (
                  <MapTabLink
                     routeName={routeName}
                     mapId={mapInfo.id}
                     leaderboardId={leaderboard.id}
                     search={getTabSearch('rank-request')}
                     active={activeTab === 'rank-request'}
                     ariaLabel={isUnrank ? t('rankRequest.unrankRequest') : t('map.rankRequest')}
                  >
                     <RankRequestStatusIcon status={getRankRequestDisplayStatus(rankRequest, leaderboard.id)} />
                     <span className={cn('hidden md:inline', isUnrank && activeTab === 'rank-request' && 'text-destructive')}>
                        {isUnrank ? t('rankRequest.unrankRequest') : t('map.rankRequest')}
                     </span>
                  </MapTabLink>
               )}
            </div>
            {activeTab === 'leaderboard' && (
               <>
                  <Separator orientation="vertical" variant="gradient" size="toolbar" className="md:order-4" />
                  <div className="shrink-0 md:order-5">
                     <MapLeaderboardFilters search={search} buildLocation={buildLocation} parseSearch={parseSearch} />
                  </div>
               </>
            )}
            <div className="ml-auto shrink-0 md:order-6">{headerActions}</div>
         </div>
         <Separator variant="fade" className="hidden md:block" />

         {activeTab === 'leaderboard' && (
            <ScoresList
               leaderboard={leaderboard}
               mapName={mapInfo.songName}
               leaderboardScores={leaderboardScores}
               search={search}
               buildLocation={buildLocation}
            />
         )}

         {activeTab === 'insights' && <MapInsights leaderboardId={leaderboard.id} />}

         {activeTab === 'rank-request' && rankRequest && (
            <MapRankRequestDetails leaderboardId={leaderboard.id} rankRequest={rankRequest} userPermissions={userPermissions} />
         )}
      </div>
   );
}

function DifficultyToolbar({
   mapInfo,
   activeLeaderboardId,
   hasMultipleGameModes,
   activeGameMode,
   activeTab,
   search
}: {
   mapInfo: MapControllerGetMapByIdResponse;
   activeLeaderboardId: number;
   hasMultipleGameModes: boolean;
   activeGameMode: string;
   activeTab?: MapLeaderboardTab;
   search: LeaderboardSearchParams;
}) {
   const linkSearchParams: LeaderboardSearchParams = {
      page: search.page,
      search: search.search,
      scope: search.scope,
      pivot: search.pivot,
      tab: activeTab === 'rank-request' ? activeTab : search.tab
   };

   return (
      <div className="flex min-w-0 items-center gap-1 md:gap-1.5">
         <MapDifficultySelection
            mapInfo={mapInfo}
            activeLeaderboardId={activeLeaderboardId}
            activeGameMode={activeGameMode}
            linkSearchParams={linkSearchParams}
            className="w-auto max-w-36 md:max-w-none"
         />
         {hasMultipleGameModes && <MapGameModeSelection mapInfo={mapInfo} activeGameMode={activeGameMode} linkSearchParams={linkSearchParams} />}
      </div>
   );
}

function MapTabLink({
   routeName,
   mapId,
   leaderboardId,
   search,
   active,
   ariaLabel,
   children
}: {
   routeName: MapLeaderboardRouteName;
   mapId: number;
   leaderboardId: number;
   search: LeaderboardSearchParams | null;
   active: boolean;
   ariaLabel: string;
   children: ReactNode;
}) {
   return (
      <Button
         variant="filter"
         size="filter"
         nativeButton={false}
         data-state={active ? 'active' : 'inactive'}
         className="cursor-pointer data-[state=active]:pointer-events-none"
         render={
            routeName === 'map' ? (
               <mapRoute.Link
                  params={{ id: mapId }}
                  search={search ?? { page: 1 }}
                  resetScroll={false}
                  aria-label={ariaLabel}
                  aria-current={active ? 'page' : undefined}
               />
            ) : (
               <mapDifficultyRoute.Link
                  params={{ id: mapId, leaderboardId }}
                  search={search ?? { page: 1 }}
                  resetScroll={false}
                  aria-label={ariaLabel}
                  aria-current={active ? 'page' : undefined}
               />
            )
         }
      >
         {children}
      </Button>
   );
}

function RankRequestStatusIcon({ status }: { status: RankRequest['approvalStatus'] }) {
   const t = useTranslations();
   const config = rankRequestStatusIcon[status];
   const Icon = config.icon;
   const label =
      status === 'APPROVED'
         ? t('rankRequest.statusApproved')
         : status === 'DENIED'
           ? t('rankRequest.statusDenied')
           : status === 'REPLACED'
             ? t('rankRequest.statusReplaced')
             : t('rankRequest.statusInProgress');

   return (
      <Tooltip>
         <TooltipTrigger
            delay={400}
            render={
               <span
                  className={cn('inline-flex size-4 shrink-0 items-center justify-center rounded-full text-white', config.className)}
                  aria-label={label}
               />
            }
         >
            <Icon className="size-2" />
         </TooltipTrigger>
         <TooltipContent>{label}</TooltipContent>
      </Tooltip>
   );
}

function ScoresList<TLocation>({
   leaderboard,
   mapName,
   leaderboardScores,
   search,
   buildLocation
}: {
   leaderboard: ScoredLeaderboard;
   mapName: string;
   leaderboardScores: LeaderboardScores;
   search: LeaderboardSearchParams;
   buildLocation: RouteLocationBuilder<LeaderboardSearchParams, TLocation>;
}) {
   const t = useTranslations();
   const currentPage = search.page ?? 1;
   const isScoped = !!search.scope || !!search.search || !!search.pivot;

   if (!leaderboardScores || leaderboardScores.data.length === 0) {
      return (
         <div className="text-muted-foreground flex flex-col items-center gap-2 py-16">
            <FaTrophy className="size-8 opacity-20" />
            <p className="text-sm font-medium">{isScoped ? t('map.noScoresFound') : t('map.noScoresYet')}</p>
            <p className="text-xs opacity-60">{isScoped ? t('map.adjustFilters') : t('map.beFirstScore')}</p>
         </div>
      );
   }

   const getPageLocation = (page: number) => buildLocation(updateSearchParams(search, { page: page > 1 ? page : undefined }));

   return (
      <div className="flex flex-col gap-3">
         <LeaderboardScoresTable
            scores={leaderboardScores.data}
            leaderboard={leaderboard}
            mapName={mapName}
            highlight={search.highlight}
            scopedPage={isScoped ? currentPage : undefined}
            scopedPageSize={isScoped ? leaderboardScores.metadata.itemsPerPage : undefined}
         />
         <div className="flex justify-center">
            <Pagination
               currentPage={currentPage}
               totalItems={leaderboardScores.metadata.totalItems}
               pageSize={leaderboardScores.metadata.itemsPerPage}
               getPageLocation={getPageLocation}
            />
         </div>
      </div>
   );
}
