import '@tanstack/react-start/server-only';

import { Result, TaggedError } from 'better-result';
import * as z from 'zod';

import type { HomeBswcMatch, HomeBswcPromo } from './bswc';

const CUBE_API_BASE_URL = 'https://api.cube.community/trpc';
const CUBE_TOURNAMENT_ID = 'bswc-2026';
const CUBE_TOURNAMENT_URL = `https://cube.community/tournaments/${CUBE_TOURNAMENT_ID}`;
const CUBE_SCHEDULE_URL = `${CUBE_TOURNAMENT_URL}/schedule`;
const CUBE_TWITCH_CHANNEL = 'cubecommunity';
const CUBE_TWITCH_URL = `https://www.twitch.tv/${CUBE_TWITCH_CHANNEL}`;
const BSWC_CACHE_MS = 60 * 1000;
const BSWC_RETRY_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8_000;
const DELAYED_MATCH_GRACE_MS = 2 * 60 * 60 * 1000;

class BswcFetchError extends TaggedError('BswcFetchError')<{
   procedure: string;
   message: string;
   status: number | null;
   cause: unknown;
}> {}

const cubeTournamentSchema = z.object({
   name: z.string().optional(),
   summary: z.string().nullable().optional(),
   banner: z.string().nullable().optional(),
   background: z.string().nullable().optional()
});
const cubeTeamSchema = z.object({
   name: z.string(),
   image: z.string().nullable().optional()
});
const cubeMatchSchema = z.object({
   id: z.string(),
   status: z.string(),
   time: z.string().nullable(),
   team1: cubeTeamSchema.nullable(),
   team2: cubeTeamSchema.nullable()
});
const cubeLiveMatchSchema = z.object({
   live: z.boolean(),
   matchId: z.string().nullable().optional()
});

type CubeMatch = z.infer<typeof cubeMatchSchema>;

let cachedPromo: { expiresAt: number; promo: HomeBswcPromo | null } | null = null;
let pendingRefresh: Promise<void> | null = null;

export async function getHomeBswcPromo() {
   if (cachedPromo && cachedPromo.expiresAt > Date.now()) return cachedPromo.promo;

   if (!pendingRefresh) {
      pendingRefresh = refreshHomeBswcPromo().finally(() => {
         pendingRefresh = null;
      });
   }

   // tournament data is optional, so never hold a page response open for it
   return cachedPromo?.promo ?? null;
}

async function refreshHomeBswcPromo() {
   const promo = await loadHomeBswcPromo();
   cachedPromo = {
      expiresAt: Date.now() + (promo ? BSWC_CACHE_MS : BSWC_RETRY_MS),
      promo
   };
}

async function loadHomeBswcPromo(): Promise<HomeBswcPromo | null> {
   const [tournament, matches, live] = await Promise.all([
      fetchOptionalTrpc('tournaments.getTourney', cubeTournamentSchema),
      fetchOptionalTrpc('bracket.getMatches', z.array(cubeMatchSchema)),
      fetchOptionalTrpc('bracket.getOnGoingMatch', cubeLiveMatchSchema)
   ]);

   if (!matches) return null;

   const now = Date.now();
   const upcomingMatches = matches
      .filter((match) => match.status !== 'COMPLETE')
      .flatMap((match) => {
         const scheduled = toScheduledMatch(match);
         return scheduled ? [scheduled] : [];
      })
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));

   const delayedMatch = findDelayedMatch(upcomingMatches, now);
   const futureMatch = upcomingMatches.find((match) => Date.parse(match.startsAt) > now) ?? null;
   const liveRawMatch = live?.live && live.matchId ? (matches.find((match) => match.id === live.matchId) ?? null) : null;

   return {
      name: tournament?.name ?? 'Beat Saber World Cup 2026',
      summary: tournament?.summary?.replace(/\.$/, '') ?? null,
      bannerUrl: tournament?.banner ?? null,
      backgroundUrl: tournament?.background ?? null,
      infoHref: CUBE_TOURNAMENT_URL,
      scheduleHref: CUBE_SCHEDULE_URL,
      twitchHref: CUBE_TWITCH_URL,
      twitchChannel: CUBE_TWITCH_CHANNEL,
      nextMatch: delayedMatch ?? futureMatch,
      liveMatch: liveRawMatch ? toScheduledMatch(liveRawMatch) : null
   };
}

async function fetchOptionalTrpc<TSchema extends z.ZodType>(procedure: string, dataSchema: TSchema): Promise<z.output<TSchema> | null> {
   const result = await fetchCubeTrpc(procedure, dataSchema);
   return Result.match(result, {
      ok: (value) => value,
      err: (error) => {
         const cause = error.cause instanceof Error ? error.cause.message : String(error.cause);
         console.warn(`[home bswc] ${error.message}: ${cause}`);
         return null;
      }
   });
}

async function fetchCubeTrpc<TSchema extends z.ZodType>(procedure: string, dataSchema: TSchema): Promise<Result<z.output<TSchema>, BswcFetchError>> {
   const url = new URL(`${CUBE_API_BASE_URL}/${procedure}`);
   url.searchParams.set('input', JSON.stringify({ json: { tournamentId: CUBE_TOURNAMENT_ID } }));

   const responseResult = await Result.tryPromise({
      try: () =>
         fetch(url, {
            cache: 'no-store',
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
         }),
      catch: (cause) =>
         new BswcFetchError({
            procedure,
            message: `${procedure} request failed`,
            status: null,
            cause
         })
   });
   if (Result.isError(responseResult)) return responseResult;

   const response = responseResult.value;
   if (!response.ok) {
      return Result.err(
         new BswcFetchError({
            procedure,
            message: `${procedure} request failed (${response.status})`,
            status: response.status,
            cause: response.statusText
         })
      );
   }

   const payloadSchema = z.object({
      result: z
         .object({
            data: z.object({ json: dataSchema.optional() }).optional()
         })
         .optional()
   });

   const payloadResult = await Result.tryPromise({
      try: async () => payloadSchema.parse(await response.json()),
      catch: (cause) =>
         new BswcFetchError({
            procedure,
            message: `${procedure} response was invalid`,
            status: response.status,
            cause
         })
   });
   if (Result.isError(payloadResult)) return payloadResult;

   const data = payloadResult.value.result?.data?.json;
   if (data == null) {
      return Result.err(
         new BswcFetchError({
            procedure,
            message: `${procedure} response did not include data`,
            status: response.status,
            cause: payloadResult.value
         })
      );
   }

   return Result.ok(data);
}

function toScheduledMatch(match: CubeMatch): HomeBswcMatch | null {
   if (!match.time || !match.team1 || !match.team2) return null;

   return {
      id: match.id,
      startsAt: new Date(match.time).toISOString(),
      team1: { name: match.team1.name, imageUrl: match.team1.image ?? null },
      team2: { name: match.team2.name, imageUrl: match.team2.image ?? null }
   };
}

function findDelayedMatch(matches: HomeBswcMatch[], now: number) {
   for (let index = matches.length - 1; index >= 0; index--) {
      const match = matches[index];
      const startsAt = Date.parse(match.startsAt);
      if (startsAt <= now && now - startsAt <= DELAYED_MATCH_GRACE_MS) return match;
   }

   return null;
}
