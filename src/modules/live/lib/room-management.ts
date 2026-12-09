import type { LiveRoomPlayerListRow } from '@/modules/live/components/live-room-player-list';
import type { LudusReplayScore, LudusRoomState } from '@/modules/live/ludus/packets/protobuf';
import type {
   LiveMatchRoomControllerListRoomsItem,
   LiveTournamentRosterControllerListAuthorizedPlayersItem,
   LiveTournamentRosterControllerListTeamsItem
} from '@/shared/api/generated/ApiParams';

export type RoomMember = LiveMatchRoomControllerListRoomsItem['members'][number];

export type RoomPlayerDraft = {
   playerId: string;
   player: NonNullable<LiveTournamentRosterControllerListAuthorizedPlayersItem['player']> | null;
   teamName: string | null;
   active: boolean;
};

const roomPlaybackFreshMs = 5_000;

export function getAddedTeamIds(
   teams: LiveTournamentRosterControllerListTeamsItem[],
   authorizedPlayers: LiveTournamentRosterControllerListAuthorizedPlayersItem[],
   playerIds: ReadonlySet<string>
) {
   return new Set(
      teams
         .filter((team) => {
            const teamPlayers = authorizedPlayers.filter((player) => player.teamId === team.id);
            return teamPlayers.length > 0 && teamPlayers.every((player) => playerIds.has(player.playerId));
         })
         .map((team) => team.id)
   );
}

export function getRoomPlayerRows(
   roomPlayers: RoomPlayerDraft[],
   members: RoomMember[],
   ludusRoom: LudusRoomState | null,
   roomScores: LudusReplayScore[],
   connectedLabel: string,
   countdownLabel: string | null
): LiveRoomPlayerListRow[] {
   const membersByPlayerId = new Map(members.map((member) => [member.playerId, member]));
   const hasLiveRoomState = ludusRoom != null;
   const connectedIds = new Set(ludusRoom?.playerIds ?? []);
   const statesByPlayerId = new Map((ludusRoom?.playerStates ?? []).map((state) => [state.playerId, state]));
   const scoresByPlayerId = new Map(roomScores.map((score) => [score.playerId, score]));

   return roomPlayers.map((player) => {
      const member = membersByPlayerId.get(player.playerId) ?? null;
      const playerState = statesByPlayerId.get(player.playerId);
      const score = scoresByPlayerId.get(player.playerId);
      const connected = hasLiveRoomState ? Boolean(playerState) || connectedIds.has(player.playerId) : Boolean(member?.connected);
      const isBot = hasLiveRoomState ? (playerState?.isBot ?? false) : (member?.isBot ?? false);

      return {
         playerId: player.playerId,
         player: player.player,
         teamName: player.teamName,
         member: member ? { ...member, connected } : null,
         active: member?.active ?? player.active,
         isBot,
         stateLabel: countdownLabel ?? (connected && !member ? connectedLabel : undefined),
         playState: playerState?.playState ?? (hasLiveRoomState ? 'IDLE' : member?.playState),
         downloadState: playerState?.downloadState ?? (hasLiveRoomState ? 'NONE' : member?.downloadState),
         readyState: playerState?.readyState ?? 'NOT_READY',
         errorMessage: playerState?.errorMessage,
         score: score ? { ...score, rank: score.rank || null } : null
      };
   });
}

export function getRoomPlayback(ludusRoom: LudusRoomState | null, roomScores: LudusReplayScore[], nowMs: number) {
   const freshScores = roomScores.filter((score) => {
      const sourceTimeMs = score.sourceServerTimeUnixMs > 0 ? score.sourceServerTimeUnixMs : score.sourceReceivedAtUnixMs;
      return nowMs - sourceTimeMs <= roomPlaybackFreshMs;
   });
   if (freshScores.length === 0) return { playing: ludusRoom?.playing ?? false, songPositionMs: null };

   const playingIds = new Set((ludusRoom?.playerStates ?? []).filter((player) => player.playState === 'PLAYING').map((player) => player.playerId));
   const tickingScoreIds = playingIds.size > 0 ? playingIds : new Set(freshScores.map((score) => score.playerId));
   const matchingScores = freshScores.filter((score) => tickingScoreIds.has(score.playerId));
   const tickingScores = matchingScores.length > 0 ? matchingScores : freshScores;

   return {
      playing: true,
      songPositionMs: Math.max(...tickingScores.map((score) => score.songPositionMs + Math.max(0, nowMs - score.sourceReceivedAtUnixMs)))
   };
}
