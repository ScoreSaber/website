import { skipToken, useQuery } from '@tanstack/react-query';

import type { LeaderboardControllerGetLeaderboardByIdResponse } from '@/shared/api/generated/ApiParams';
import { getRealmPPCurve } from '@/shared/api/realm-pp';
import { calculateCurvePP } from '@/shared/format/pp-curve';
import { starsToPP } from '@/shared/format/star-conversion';
import { optionalApiData } from '@/shared/result/api';

export interface ScorePPContext {
   leaderboard: Pick<LeaderboardControllerGetLeaderboardByIdResponse, 'id' | 'realm'>;
   mods: string[];
}

const noPP = new Set(['NF', 'NO', 'NB', 'NA', 'SS']);

export function useScorePP(context: ScorePPContext | undefined, accuracy: number) {
   const leaderboard = context?.leaderboard;
   const { data, isLoading } = useQuery({
      queryKey: ['realmPPCurve', leaderboard?.realm.realmId, leaderboard?.id],
      queryFn: leaderboard ? () => optionalApiData(getRealmPPCurve(leaderboard.realm.realmId, leaderboard.id)) : skipToken,
      staleTime: 5 * 60 * 1000
   });
   if (!data || !context) return { pp: null, isLoading };
   if (data.maxPP != null && context.mods.some((mod) => noPP.has(mod.trim().toUpperCase()))) return { pp: 0, isLoading };

   const { realm } = context.leaderboard;
   const curve = realm.positiveModifiers ? data.positiveModifierCurve : data.curve;
   const pp = calculateCurvePP(accuracy, data.maxPP ?? starsToPP(realm.stars), curve);
   return { pp, isLoading };
}
