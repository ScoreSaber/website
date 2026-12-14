import { api } from './ApiInstance';

import type { PPCurve } from '@/shared/format/pp-curve';

interface RealmPPCurveResponse {
   maxPP?: number;
   curve: PPCurve;
   positiveModifierCurve: PPCurve;
}

export function getRealmPPCurve(realmId: number, leaderboardId: number) {
   return api.request<RealmPPCurveResponse>({
      path: `/api/v2/realms/${realmId}/pp-curve`,
      method: 'GET',
      query: { leaderboardId },
      format: 'json'
   });
}
