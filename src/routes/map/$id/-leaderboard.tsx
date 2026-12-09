import { linkOptions, notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { readAuthCookie } from '@/modules/auth/actions/session.server';
import type {
   LeaderboardSearchParams,
   MapLeaderboard,
   MapLeaderboardRouteName
} from '@/modules/maps/detail/map-leaderboard-view/map-leaderboard-view-types';
import { getDisplayLeaderboards } from '@/modules/maps/map-leaderboards';
import { getDefaultMapLeaderboardId, getRankRequestDisplayStatus, getRankRequestStatusLabel } from '@/modules/rank-requests/lib/model';
import { LEADERBOARD_CONTROLLER_GET_LEADERBOARD_SCORES_BY_ID_PIVOT } from '@/shared/api/generated/ApiParams';
import { api, publicApi } from '@/shared/api/server-api';
import { countryRegionSearchSchema, formatCountryRegionParam } from '@/shared/country-region';
import { formatStars } from '@/shared/format/helpers';
import { getDifficultyLabel, getDifficultyShortLabel } from '@/shared/format/strings';
import { getStatusLabel } from '@/shared/format/styling';
import { optionalApiData, pageApiData, pageDataOk } from '@/shared/result/api';
import { buildSeoHead } from '@/shared/seo/metadata';
import { isNumber, isPageNumber } from '@/shared/url-state/params';
import { leaderboardFilterPreferences } from '@/shared/url-state/persisted-filter-preferences';
import { applyPersistedSearchParams } from '@/shared/url-state/persisted-search';
import type { SearchParamsRecord } from '@/shared/url-state/search-params';
import { normalizeSearchRecord } from '@/shared/url-state/search-serializer';

export const leaderboardSearchSchema = z.object({
   page: isPageNumber,
   search: z.string().optional(),
   scope: z.enum(['country', 'region']).or(countryRegionSearchSchema),
   pivot: z.enum(LEADERBOARD_CONTROLLER_GET_LEADERBOARD_SCORES_BY_ID_PIVOT).optional(),
   highlight: isNumber.optional(),
   tab: z.enum(['leaderboard', 'insights', 'rank-request']).optional()
});

type MapLeaderboardSearch = z.output<typeof leaderboardSearchSchema>;

type MapLeaderboardRouteInput = {
   mapId: number;
   routeName: MapLeaderboardRouteName;
   search: MapLeaderboardSearch;
   rawSearch: SearchParamsRecord;
   leaderboardId?: number;
};

export const getMapLeaderboardPageData = createServerFn({ method: 'GET' })
   .validator((data: MapLeaderboardRouteInput) => data)
   .handler(async ({ data }) => {
      const rawSearchParams = normalizeSearchRecord(data.rawSearch);
      const hasSession = Boolean(readAuthCookie());
      const effectiveSearchParams = await applyPersistedSearchParams<LeaderboardSearchParams>({
         searchParams: rawSearchParams,
         parseSearch: parseLeaderboardSearch,
         storageKey: leaderboardFilterPreferences.storageKey,
         persistedKeys: leaderboardFilterPreferences.persistedKeys,
         enabled: hasSession
      });
      const parsedSearch = leaderboardSearchSchema.parse({ ...data.search, ...effectiveSearchParams });
      const searchParams = stripGuestViewerScope(parsedSearch, hasSession);
      const result = await loadMapLeaderboardPageData({
         mapId: data.mapId,
         leaderboardId: data.leaderboardId,
         searchParams,
         hasSession
      });

      return { result, searchParams };
   });

export function buildMapLeaderboardLocation({
   routeName,
   mapId,
   leaderboardId,
   search
}: {
   routeName: MapLeaderboardRouteName;
   mapId: number;
   leaderboardId: number;
   search?: LeaderboardSearchParams;
}) {
   const { page = 1, ...rest } = search ?? {};
   const routeSearch = { page, ...rest };

   if (routeName === 'map') {
      return linkOptions({ to: '/map/$id', params: { id: mapId }, search: routeSearch });
   }

   return linkOptions({
      to: '/map/$id/difficulty/$leaderboardId',
      params: { id: mapId, leaderboardId },
      search: routeSearch
   });
}

export function parseLeaderboardSearch(search: SearchParamsRecord) {
   return leaderboardSearchSchema.safeParse({ page: 1, ...search }).data ?? null;
}

export function buildMapLeaderboardHead(
   loaderData: Awaited<ReturnType<typeof getMapLeaderboardPageData>> | undefined,
   routeName: MapLeaderboardRouteName
) {
   const data = loaderData?.result.ok ? loaderData.result.data : null;
   const path =
      data && routeName === 'map' ? `/map/${data.mapInfo.id}` : data ? `/map/${data.mapInfo.id}/difficulty/${data.leaderboardId}` : undefined;

   return buildSeoHead({
      title: buildMapLeaderboardTitle(loaderData, routeName),
      description: buildMapLeaderboardDescription(loaderData, routeName),
      path,
      image: data?.mapInfo.coverUrl,
      imageAlt: data ? `${data.mapInfo.songName} cover art` : undefined,
      twitterCard: 'summary'
   });
}

function stripGuestViewerScope(searchParams: MapLeaderboardSearch, hasSession: boolean): MapLeaderboardSearch {
   if (hasSession || (searchParams.scope !== 'country' && searchParams.scope !== 'region')) return searchParams;

   const { scope: _, ...rest } = searchParams;
   return rest;
}

async function loadMapLeaderboardPageData({
   mapId,
   leaderboardId,
   searchParams,
   hasSession
}: {
   mapId: number;
   leaderboardId?: number;
   searchParams: MapLeaderboardSearch;
   hasSession: boolean;
}) {
   const page = searchParams.page ?? 1;
   const mapApi = hasSession ? api : publicApi;
   const scoreApi = searchParams.pivot || searchParams.scope === 'country' || searchParams.scope === 'region' ? api : publicApi;

   const scoresPromise =
      leaderboardId != null && searchParams.tab !== 'insights' && searchParams.tab !== 'rank-request'
         ? getLeaderboardScores(scoreApi, leaderboardId, page, searchParams)
         : null;
   const mapResult = await pageApiData(mapApi.map.mapControllerGetMapById({ id: mapId }));
   if (!mapResult.ok) return mapResult;

   const mapInfo = mapResult.data;
   const activeLeaderboardId =
      leaderboardId ?? getDefaultMapLeaderboardId(mapInfo, searchParams.tab === 'rank-request' ? 'rank-request' : 'leaderboard');
   const leaderboard = mapInfo.leaderboards.find((entry) => entry.id === activeLeaderboardId);
   if (!leaderboard) throw notFound();

   const shouldLoadScores = searchParams.tab !== 'insights' && (searchParams.tab !== 'rank-request' || mapInfo.rankRequest == null);
   const leaderboardScores = shouldLoadScores
      ? await (scoresPromise ?? getLeaderboardScores(scoreApi, activeLeaderboardId, page, searchParams))
      : null;

   return pageDataOk({
      mapInfo,
      leaderboard,
      leaderboardScores,
      leaderboardId: activeLeaderboardId
   });
}

function getLeaderboardScores(scoreApi: typeof api, leaderboardId: number, page: number, searchParams: MapLeaderboardSearch) {
   const scope =
      searchParams.scope === 'country' || searchParams.scope === 'region' ? searchParams.scope : formatCountryRegionParam(searchParams.scope);

   return optionalApiData(
      scoreApi.leaderboard.leaderboardControllerGetLeaderboardScoresById({
         id: leaderboardId,
         page,
         search: searchParams.search,
         scope,
         pivot: searchParams.pivot
      })
   );
}

function buildMapLeaderboardTitle(loaderData: Awaited<ReturnType<typeof getMapLeaderboardPageData>> | undefined, routeName: MapLeaderboardRouteName) {
   if (!loaderData?.result.ok) return 'Map';

   const { mapInfo, leaderboard } = loaderData.result.data;
   if (routeName === 'map') return mapInfo.songName;

   const hasStars = leaderboard.realm.leaderboardStatus !== 'UNRANKED' && leaderboard.realm.stars > 0;
   const difficultyName = getDifficultyLabel(leaderboard.difficulty);
   return hasStars ? `${mapInfo.songName} | ${difficultyName} (${formatStars(leaderboard.realm.stars)})` : mapInfo.songName;
}

function buildMapLeaderboardDescription(
   loaderData: Awaited<ReturnType<typeof getMapLeaderboardPageData>> | undefined,
   routeName: MapLeaderboardRouteName
) {
   if (!loaderData?.result.ok) return undefined;

   const { mapInfo, leaderboard, leaderboardId } = loaderData.result.data;
   const rankRequest = loaderData.searchParams.tab === 'rank-request' ? mapInfo.rankRequest : null;
   const requestStatus = rankRequest ? getRankRequestDisplayStatus(rankRequest, leaderboardId) : null;
   const statusLabel =
      rankRequest && requestStatus
         ? `${rankRequest.requestType === 'UNRANK' ? 'Unrank Request' : 'Rank Request'}: ${getRankRequestStatusLabel(requestStatus)}`
         : getStatusLabel(leaderboard.realm.leaderboardStatus);
   const difficultyStars = routeName === 'map' && !rankRequest ? buildDifficultyStarsLine(mapInfo.leaderboards) : undefined;

   return [
      `by ${mapInfo.songAuthorName}`,
      `mapped by ${mapInfo.levelAuthorName}`,
      statusLabel,
      ...(difficultyStars ? [difficultyStars] : []),
      `BPM: ${mapInfo.bpm}`
   ].join('\n');
}

function buildDifficultyStarsLine(leaderboards: MapLeaderboard[]) {
   const rankedLeaderboards = getDisplayLeaderboards(leaderboards, undefined, false).filter(
      (leaderboard) => leaderboard.realm.leaderboardStatus !== 'UNRANKED' && leaderboard.realm.stars > 0
   );

   if (rankedLeaderboards.length === 0) return undefined;

   return rankedLeaderboards
      .map((leaderboard) => `${getDifficultyShortLabel(leaderboard.difficulty)}: ${formatStars(leaderboard.realm.stars)}`)
      .join(' ');
}
