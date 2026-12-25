import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { isMapIdentifierSearch } from '@/modules/maps/shared/map-search';
import { buildPlaylist } from '@/modules/maps/shared/playlist';
import {
   MAP_CONTROLLER_GET_MAP_LISTINGS_SORT_BY,
   MAP_CONTROLLER_GET_MAP_LISTINGS_SORT_DIRECTION,
   MAP_CONTROLLER_GET_MAP_LISTINGS_STATUS,
   type MapControllerGetMapListingsStatus
} from '@/shared/api/generated/ApiParams';
import { publicApi } from '@/shared/api/server-api';
import { actionFailure, actionSuccess } from '@/shared/result/action';

const playlistInputSchema = z.object({
   search: z.string().trim().min(1).max(64).optional(),
   status: z.string().optional(),
   verified: z.enum(['true', 'false']).optional(),
   minStars: z.number().nonnegative().optional(),
   maxStars: z.number().nonnegative().optional(),
   sortBy: z.enum(MAP_CONTROLLER_GET_MAP_LISTINGS_SORT_BY).optional(),
   sortDirection: z.enum(MAP_CONTROLLER_GET_MAP_LISTINGS_SORT_DIRECTION).optional(),
   limit: z.number().int().min(1).max(200).optional(),
   playlistTitle: z.string().trim().min(1).max(120).optional(),
   playlistAuthor: z.string().trim().min(1).max(120).optional(),
   playlistDescription: z.string().trim().max(300).optional()
});
const mapStatusesSchema = z
   .array(z.enum(MAP_CONTROLLER_GET_MAP_LISTINGS_STATUS).optional().catch(undefined))
   .transform((statuses) => statuses.filter((status) => status != null));

export type PlaylistInput = z.infer<typeof playlistInputSchema>;

const MAP_LISTING_API_LIMIT = 100;

export async function downloadMapPlaylist(input: PlaylistInput) {
   return downloadMapPlaylistFn({ data: input });
}

export function getMapPlaylistTitle(input: PlaylistInput) {
   if (input.playlistTitle) return input.playlistTitle;
   if (input.sortBy === 'latestRankedAt') return 'ScoreSaber recent ranked maps';
   if (input.minStars != null || input.maxStars != null) {
      const min = input.minStars?.toFixed(1) ?? '0.0';
      const max = input.maxStars?.toFixed(1) ?? '16.0';
      return `ScoreSaber ${min}-${max} star maps`;
   }
   if (input.search) return `ScoreSaber maps for ${input.search}`;
   return 'ScoreSaber maps';
}

const downloadMapPlaylistFn = createServerFn({ method: 'POST' })
   .validator((input: PlaylistInput) => playlistInputSchema.parse(input))
   .handler(async ({ data }) => {
      const search = data.search?.trim();
      const identifierSearch = search ? isMapIdentifierSearch(search) : false;
      const statuses = parseMapListingStatuses(data.status) ?? getImplicitRankedStatuses(data);
      const requestedLimit = data.limit ?? MAP_LISTING_API_LIMIT;
      const listingParams = {
         search: search || undefined,
         status: !identifierSearch ? statuses : undefined,
         verified: identifierSearch ? undefined : (data.verified ?? 'true'),
         minStars: identifierSearch ? undefined : data.minStars,
         maxStars: identifierSearch ? undefined : data.maxStars,
         sortBy: data.sortBy ?? 'trending',
         sortDirection: data.sortDirection ?? 'desc'
      };
      const responses = await Promise.all(
         Array.from({ length: Math.ceil(requestedLimit / MAP_LISTING_API_LIMIT) }, (_, pageIndex) =>
            publicApi.map.mapControllerGetMapListings({
               ...listingParams,
               page: pageIndex + 1,
               limit: Math.min(MAP_LISTING_API_LIMIT, requestedLimit - pageIndex * MAP_LISTING_API_LIMIT)
            })
         )
      );

      const maps = responses.flatMap((response) => response.data.data).filter((map) => map.bsid);
      if (maps.length === 0) {
         return actionFailure('No BeatSaver-linked maps found for the current filters');
      }

      return actionSuccess(
         buildPlaylist({
            songs: maps.map((map) => ({ map })),
            title: getMapPlaylistTitle(data),
            author: data.playlistAuthor,
            description: data.playlistDescription,
            source: 'scoresaber.com/maps'
         })
      );
   });

function parseMapListingStatuses(status?: string) {
   const statuses = mapStatusesSchema.parse(status?.split(',').filter(Boolean) ?? []);
   return statuses.length > 0 ? statuses : undefined;
}

function getImplicitRankedStatuses(input: PlaylistInput): MapControllerGetMapListingsStatus[] | undefined {
   if (input.sortBy === 'highestStars' || input.sortBy === 'latestRankedAt' || input.minStars != null || input.maxStars != null) {
      return ['RANKED'];
   }

   return undefined;
}
