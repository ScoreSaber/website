'use client';

import { useAuth } from '@/modules/auth';
import { MapHeaderActions } from '@/modules/maps/detail/map-header-actions';
import { MapLeaderboardContent } from '@/modules/maps/detail/map-leaderboard-view/map-leaderboard-content';
import { MapLeaderboardHero } from '@/modules/maps/detail/map-leaderboard-view/map-leaderboard-hero';
import type { MapLeaderboardViewProps } from '@/modules/maps/detail/map-leaderboard-view/map-leaderboard-view-types';
import { getGameModeFromRawDifficulty } from '@/shared/format/strings';
import { isLeaderboardRanked } from '@/shared/format/styling';
import Permissions from '@/shared/permissions';

export function MapLeaderboardView<TLocation>({
   routeName,
   mapInfo,
   leaderboard,
   leaderboardScores,
   search,
   buildLocation,
   parseSearch
}: MapLeaderboardViewProps<TLocation>) {
   const { user } = useAuth();
   const userPermissions = user?.permissions ?? 0;
   const activeGameMode = getGameModeFromRawDifficulty(leaderboard.rawDifficulty);
   const hasMultipleGameModes = new Set(mapInfo.leaderboards.map((lb) => getGameModeFromRawDifficulty(lb.rawDifficulty))).size > 1;
   const rankRequest = mapInfo.rankRequest;
   const requestedTab = search.tab ?? 'leaderboard';
   const activeTab = requestedTab === 'rank-request' && rankRequest == null ? 'leaderboard' : requestedTab;
   const canCreateRequest = Permissions.checkPermissionNumber(userPermissions, Permissions.security.RT | Permissions.security.RTR);
   const canModerate = Permissions.checkPermissionNumber(userPermissions, Permissions.security.NAT);
   const canApprove = Permissions.checkPermissionNumber(userPermissions, Permissions.security.ADMIN);
   const canAdmin = Permissions.checkPermissionNumber(userPermissions, Permissions.security.ADMIN | Permissions.security.PANDA);

   return (
      <div className="flex flex-col gap-3">
         <MapLeaderboardHero mapInfo={mapInfo} leaderboard={leaderboard} linkSearchParams={search} />

         <MapLeaderboardContent
            mapInfo={mapInfo}
            routeName={routeName}
            leaderboard={leaderboard}
            leaderboardScores={leaderboardScores}
            search={search}
            activeTab={activeTab}
            activeGameMode={activeGameMode}
            hasMultipleGameModes={hasMultipleGameModes}
            userPermissions={userPermissions}
            headerActions={
               <MapHeaderActions
                  mapInfo={mapInfo}
                  leaderboardId={leaderboard.id}
                  isRanked={isLeaderboardRanked(leaderboard)}
                  requestId={rankRequest?.id}
                  canCreateRequest={canCreateRequest}
                  canModerate={canModerate}
                  canApprove={canApprove}
                  canAdmin={canAdmin}
                  activeTab={activeTab}
               />
            }
            buildLocation={buildLocation}
            parseSearch={parseSearch}
         />
      </div>
   );
}
