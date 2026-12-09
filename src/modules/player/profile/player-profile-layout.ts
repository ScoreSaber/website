import { METRIC_KEYS } from '@/modules/player/chart/chart-types';
import type { PlayerControllerGetPlayerResponse } from '@/shared/api/generated/ApiParams';

type StoredCustomization = PlayerControllerGetPlayerResponse['profileCustomization'];

export type PlayerProfileStatId = NonNullable<StoredCustomization['statOrder']>[number];
export type ProfileSectionId = NonNullable<StoredCustomization['sectionOrder']>[number];

export const PLAYER_PROFILE_STAT_IDS: PlayerProfileStatId[] = [
   'rankedPlays',
   'rankedScore',
   'rankedAcc',
   'plusOnePP',
   'totalPlays',
   'totalScore',
   'joined',
   'replayViews',
   'role'
];
export const PROFILE_SECTION_IDS: ProfileSectionId[] = ['charts', 'bio', 'pinnedScores', 'scores'];
export const REQUIRED_PROFILE_SECTION_IDS: readonly ProfileSectionId[] = ['scores'];

export type ProfileLayout = ReturnType<typeof normalizeProfileLayout>;

export function normalizeProfileLayout(customization: Pick<StoredCustomization, 'statOrder' | 'enabledStatIds' | 'chartMetricIds' | 'sectionOrder'>) {
   return {
      statOrder: normalizeOrder(customization.statOrder, PLAYER_PROFILE_STAT_IDS, PLAYER_PROFILE_STAT_IDS),
      enabledStatIds: normalizeOrder(customization.enabledStatIds ?? customization.statOrder, PLAYER_PROFILE_STAT_IDS),
      chartMetricIds: normalizeOrder(customization.chartMetricIds, METRIC_KEYS),
      sectionOrder: normalizeOrder(customization.sectionOrder, PROFILE_SECTION_IDS, REQUIRED_PROFILE_SECTION_IDS)
   };
}

export function pickInOrder<T>(order: readonly T[], items: readonly T[]) {
   return order.filter((item) => items.includes(item));
}

function normalizeOrder<T extends string>(items: T[] | null, allowed: readonly T[], alwaysIncluded: readonly T[] = []) {
   const ordered = items === null ? [...allowed] : [...new Set(items)].filter((item) => allowed.includes(item));
   return [...ordered, ...alwaysIncluded.filter((item) => !ordered.includes(item))];
}
