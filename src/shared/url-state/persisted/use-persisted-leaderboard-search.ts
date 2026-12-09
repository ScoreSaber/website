'use client';

import { z } from 'zod';

import { useAuth } from '@/modules/auth';
import { LEADERBOARD_CONTROLLER_GET_LEADERBOARD_SCORES_BY_ID_PIVOT } from '@/shared/api/generated/ApiParams';
import { countryRegionSearchSchema, type CountryRegionFilterValue } from '@/shared/country-region';
import { leaderboardFilterPreferences } from '@/shared/url-state/persisted-filter-preferences';
import { usePersistedSearch } from '@/shared/url-state/persisted/use-persisted-search';
import type { SearchParamsRecord } from '@/shared/url-state/search-params';

type LeaderboardSearchParams = SearchParamsRecord & {
   page: number;
   search?: string;
   scope?: CountryRegionFilterValue | 'country' | 'region';
   pivot?: (typeof LEADERBOARD_CONTROLLER_GET_LEADERBOARD_SCORES_BY_ID_PIVOT)[number];
   highlight?: number;
   tab?: 'leaderboard' | 'rank-request';
};

const defaultLeaderboardSearch: LeaderboardSearchParams = { page: 1 };

const persistedLeaderboardSearchSchema = z.object({
   search: z.string().optional().catch(undefined),
   scope: z.union([z.enum(['country', 'region']), countryRegionSearchSchema]).catch(undefined),
   pivot: z.enum(LEADERBOARD_CONTROLLER_GET_LEADERBOARD_SCORES_BY_ID_PIVOT).optional().catch(undefined),
   highlight: z.number().optional().catch(undefined),
   tab: z.enum(['leaderboard', 'rank-request']).optional().catch(undefined)
});

export function usePersistedLeaderboardSearch(search?: Partial<LeaderboardSearchParams>) {
   const { user } = useAuth();

   return usePersistedSearch<LeaderboardSearchParams>({
      search,
      fallback: defaultLeaderboardSearch,
      parseSearch: parsePersistedLeaderboardSearch,
      storageKey: leaderboardFilterPreferences.storageKey,
      persistedKeys: user ? leaderboardFilterPreferences.persistedKeys : [],
      legacyStorageKeys: leaderboardFilterPreferences.legacyStorageKeys
   });
}

function parsePersistedLeaderboardSearch(search: SearchParamsRecord): LeaderboardSearchParams {
   return { page: 1, ...persistedLeaderboardSearchSchema.parse(search) };
}
