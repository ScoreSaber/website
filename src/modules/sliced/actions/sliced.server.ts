import '@tanstack/react-start/server-only';

import { notFound } from '@tanstack/react-router';
import { Result, TaggedError } from 'better-result';
import type { z } from 'zod';

import { env } from '@/env';
import { readAuthCookie } from '@/modules/auth/actions/session.server';
import { slicedNotEligibleSchema } from '@/modules/sliced/sliced-not-eligible';
import { slicedMetaSchema, slicedPlayerSchema, slicedYearsSchema } from '@/modules/sliced/sliced-schema';
import { api, publicApi } from '@/shared/api/server-api';
import { optionalApiData, pageApiData, pageDataOk, type PageDataResult } from '@/shared/result/api';

const FETCH_TIMEOUT_MS = 10_000;

class SlicedFetchError extends TaggedError('SlicedFetchError')<{
   message: string;
   status: number | null;
   cause: unknown;
}> {}

export async function loadSlicedStory(playerParam: string, requestedYear: number | null) {
   const base = slicedBaseUrl();
   const [player, yearsResult] = await Promise.all([
      pageApiData(publicApi.player.playerControllerGetPlayer({ id: playerParam.toLowerCase() })),
      fetchSlicedJson(`${base}/years.json`, slicedYearsSchema)
   ]);
   if (!player.ok) return player;
   if (player.data.banned) throw notFound();
   const years = slicedPageData(yearsResult);
   if (!years.ok) return years;

   const playerId = player.data.id;
   const available = await availableYears(base, playerId, years.data.years);
   if (requestedYear !== null && !years.data.years.includes(requestedYear)) throw notFound();
   const year = requestedYear ?? available.at(-1);
   if (year === undefined || !available.includes(year)) throw await notEligible(base, year ?? Math.max(...years.data.years), player.data.name);

   const story = slicedPageData(await fetchSlicedJson(playerFileUrl(base, year, playerId), slicedPlayerSchema));
   if (!story.ok) return story;

   return pageDataOk({
      story: story.data,
      slug: player.data.vanity ?? playerId,
      years: available,
      cardImageUrl: `${base}/${year}/cards/${playerId}.png`
   });
}

export async function loadSlicedLinkCard(playerId: string, year: number) {
   return slicedPageData(await fetchSlicedJson(playerFileUrl(slicedBaseUrl(), year, playerId), slicedPlayerSchema));
}

export async function loadSlicedPromo() {
   const release = await latestRelease();
   if (!release) return null;
   const me = readAuthCookie() ? await optionalApiData(api.user.userControllerGetMe()) : null;
   if (!me) return { year: release.year, slug: null };
   return (await hasSlicedFile(playerFileUrl(release.base, release.year, me.id))) ? { year: release.year, slug: me.vanity ?? me.id } : null;
}

export async function loadSlicedPlayerYear(playerId: string) {
   const release = await latestRelease();
   if (!release) return null;
   return (await hasSlicedFile(playerFileUrl(release.base, release.year, playerId))) ? release.year : null;
}

export async function loadSlicedHome() {
   const base = slicedBaseUrl();
   if (!readAuthCookie()) return null;
   const [me, yearsResult] = await Promise.all([
      optionalApiData(api.user.userControllerGetMe()),
      fetchSlicedJson(`${base}/years.json`, slicedYearsSchema)
   ]);
   if (!me) return null;
   const years = slicedPageData(yearsResult);
   if (!years.ok) return years;

   const available = await availableYears(base, me.id, years.data.years);
   if (available.length === 0) throw await notEligible(base, Math.max(...years.data.years), me.name);
   return pageDataOk({ slug: me.vanity ?? me.id, years: available.toReversed() });
}

function slicedBaseUrl() {
   if (!env.SLICED_URL) throw notFound();
   return env.SLICED_URL;
}

function playerFileUrl(base: string, year: number, playerId: string) {
   return `${base}/${year}/players/${playerId}.json`;
}

async function latestRelease() {
   const base = env.SLICED_URL;
   if (!base) return null;
   const years = await fetchSlicedJson(`${base}/years.json`, slicedYearsSchema);
   return Result.isOk(years) ? { base, year: Math.max(...years.value.years) } : null;
}

async function availableYears(base: string, playerId: string, years: number[]) {
   const checked = await Promise.all(years.map(async (year) => ((await hasSlicedFile(playerFileUrl(base, year, playerId))) ? year : null)));
   return checked.filter((year) => year !== null).toSorted((a, b) => a - b);
}

async function notEligible(base: string, year: number, name: string) {
   const meta = await fetchSlicedJson(`${base}/${year}/meta.json`, slicedMetaSchema);
   if (Result.isError(meta)) return notFound();
   const data: z.infer<typeof slicedNotEligibleSchema> = { name, year, minimumPlays: meta.value.minimumPlays };
   return notFound({ data });
}

function fetchSlicedJson<T>(url: string, schema: z.ZodType<T>) {
   return Result.tryPromise({
      try: async () => {
         const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
         if (!response.ok) {
            throw new SlicedFetchError({ message: `failed to load ${url}`, status: response.status, cause: `responded ${response.status}` });
         }
         return schema.parse(await response.json());
      },
      catch: (cause) => (SlicedFetchError.is(cause) ? cause : new SlicedFetchError({ message: `failed to load ${url}`, status: null, cause }))
   });
}

function slicedPageData<T>(result: Result<T, SlicedFetchError>): PageDataResult<T> {
   if (Result.isOk(result)) return pageDataOk(result.value);
   if (result.error.status === 404) throw notFound();
   console.warn(`[sliced] ${result.error.message}`, result.error.cause);
   return { ok: false, status: null, message: result.error.message };
}

async function hasSlicedFile(url: string) {
   const response = await Result.tryPromise(() => fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) }));
   return Result.isOk(response) && response.value.ok;
}
