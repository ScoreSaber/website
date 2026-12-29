import '@tanstack/react-start/server-only';

import { getCookie } from '@tanstack/react-start/server';

import { PLAYER_EVENT_DISMISSED_COOKIE, PLAYER_EVENTS, type PlayerEvent } from '@/modules/player/events/player-events';
import { ppv3Selected } from '@/shared/api/realm';
import { publicApi } from '@/shared/api/server-api';
import { optionalApiData } from '@/shared/result/api';

const CACHE_MS = 60 * 1000;

export type PlayerEventDetails = NonNullable<Awaited<ReturnType<typeof loadPlayerEvent>>>;

const cachedEvents = new Map<string, { expiresAt: number; details: ReturnType<typeof loadPlayerEvent> }>();

export async function getPlayerEvents(accountId?: string) {
   const events = PLAYER_EVENTS.filter(
      (event) =>
         Date.parse(event.endsAt) > Date.now() &&
         (accountId ? event.accountId === accountId : !getCookie(PLAYER_EVENT_DISMISSED_COOKIE + event.accountId))
   );
   const details = await Promise.all(events.map(getCachedPlayerEvent));

   return details.filter((event) => event !== null);
}

function getCachedPlayerEvent(event: PlayerEvent) {
   const key = `${event.accountId}:${ppv3Selected()}`;
   const cached = cachedEvents.get(key);
   if (cached && cached.expiresAt > Date.now()) return cached.details;

   const details = loadPlayerEvent(event);
   cachedEvents.set(key, { expiresAt: Date.now() + CACHE_MS, details });
   return details;
}

async function loadPlayerEvent(event: PlayerEvent) {
   const [account, goal, members] = await Promise.all([
      optionalApiData(publicApi.player.playerControllerGetPlayerBasic({ id: event.accountId })),
      optionalApiData(publicApi.player.playerControllerGetPlayers({ page: event.goalRank, limit: 1 })),
      Promise.all(
         event.members.map(async (member) => {
            const player = await optionalApiData(publicApi.player.playerControllerGetPlayerBasic({ id: member.playerId }));
            return { ...member, country: player?.country, rank: player?.stats.rank };
         })
      )
   ]);
   const goalPP = goal?.data[0]?.stats.totalPP;
   if (!account || !goalPP) return null;

   members.sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));
   return { ...event, account, goalPP, members };
}
