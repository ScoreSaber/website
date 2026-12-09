'use client';

import { useState } from 'react';

import { type MapCardLeaderboard, MapDifficultyChip } from '@/modules/maps/shared/map-difficulty-chip';

export type StarRangeFilter = {
   min: number;
   max: number;
};

interface MapDifficultyChipsProps {
   mapId: number;
   leaderboards: MapCardLeaderboard[];
   expandLowest?: boolean;
   starRange?: StarRangeFilter;
}

export function MapDifficultyChips({ mapId, leaderboards, expandLowest, starRange }: MapDifficultyChipsProps) {
   const defaultLeaderboards = starRange ? leaderboards.filter((lb) => matchesStarRange(lb, starRange)) : leaderboards;
   const defaultChipId = (expandLowest ? defaultLeaderboards.at(0) : defaultLeaderboards.at(-1))?.id ?? null;
   const starRangeKey = starRange ? `${starRange.min}-${starRange.max}` : '';
   const [selection, setSelection] = useState<{ chipId: number; starRangeKey: string } | null>(null);

   const selectedLeaderboard =
      selection && selection.starRangeKey === starRangeKey ? leaderboards.find((lb) => lb.id === selection.chipId) : undefined;
   const expandedChipId =
      selectedLeaderboard && (!starRange || matchesStarRange(selectedLeaderboard, starRange)) ? selectedLeaderboard.id : defaultChipId;

   return (
      <div className="flex flex-nowrap items-center gap-1">
         {leaderboards.map((lb) => (
            <MapDifficultyChip
               key={lb.id}
               mapId={mapId}
               leaderboard={lb}
               isExpanded={expandedChipId === lb.id}
               isDimmed={!!starRange && !matchesStarRange(lb, starRange)}
               onExpandAction={() => setSelection({ chipId: lb.id, starRangeKey })}
            />
         ))}
      </div>
   );
}

function matchesStarRange(leaderboard: MapCardLeaderboard, starRange: StarRangeFilter) {
   const stars = leaderboard.realm.stars;
   return leaderboard.realm.leaderboardStatus === 'RANKED' && stars >= starRange.min && stars <= starRange.max;
}
