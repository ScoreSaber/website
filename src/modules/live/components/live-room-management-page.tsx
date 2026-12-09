'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { Link, useRouter } from '@tanstack/react-router';
import { Result } from 'better-result';
import {
   ArrowLeft,
   Bot,
   Loader2,
   MessageSquare,
   MoreHorizontal,
   Play,
   RotateCcw,
   Settings,
   Trash2,
   UserCheck,
   UserPlus,
   Users,
   UserX
} from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'use-intl';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
   DropdownMenu,
   DropdownMenuCheckboxItem,
   DropdownMenuContent,
   DropdownMenuGroup,
   DropdownMenuItem,
   DropdownMenuLabel,
   DropdownMenuRadioGroup,
   DropdownMenuRadioItem,
   DropdownMenuSeparator,
   DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { useAuth } from '@/modules/auth';
import {
   bottifyLivePlayer,
   bottifyLivePlayers,
   closeLiveRoom,
   deleteLiveRoom,
   promptLiveRoom,
   returnLiveRoomToMenu,
   setLiveRoomMembers,
   setLiveRoomSong,
   startLiveRoomMap,
   unbottifyLivePlayer,
   upsertLiveRoom
} from '@/modules/live/actions/admin';
import { LiveRoomChatSheet } from '@/modules/live/components/live-room-chat-panel';
import { LiveRoomCodePill } from '@/modules/live/components/live-room-code-pill';
import { LiveRoomControlsSheet } from '@/modules/live/components/live-room-controls-sheet';
import { LiveRoomFinalScoresTable } from '@/modules/live/components/live-room-final-scores-table';
import { LivePlayerCell, LiveRoomPlayerList, type LiveRoomPlayerListRow } from '@/modules/live/components/live-room-player-list';
import { LiveSongSelectDialog } from '@/modules/live/components/live-song-select-dialog';
import { LiveTournamentPlayerSelectDialog } from '@/modules/live/components/live-tournament-player-select-dialog';
import { LiveTournamentTeamSelectDialog } from '@/modules/live/components/live-tournament-team-select-dialog';
import { CheckboxRow, LiveTableShell } from '@/modules/live/components/live-ui';
import { getAddedTeamIds, getRoomPlayback, getRoomPlayerRows, type RoomMember, type RoomPlayerDraft } from '@/modules/live/lib/room-management';
import type { LudusPromptResponse, LudusRoomState } from '@/modules/live/ludus/packets/protobuf';
import { useLudus } from '@/modules/live/ludus/use-ludus';
import type { LiveMatchRoomControllerSetRoomMembersPayload, LiveMatchRoomControllerSetRoomSongPayload } from '@/shared/api/generated/Api';
import type {
   LiveMatchRoomControllerGetRoomViewResponse,
   LiveMatchRoomControllerListRoomsItem,
   LiveMatchRoomControllerSetRoomMembersResponse,
   LiveMatchRoomControllerSetRoomSongResponse,
   LiveMatchRoomControllerUpsertRoomResponse,
   LiveTournamentRosterControllerListTeamsItem,
   LiveTournamentRosterControllerListAuthorizedPlayersItem
} from '@/shared/api/generated/ApiParams';
import { getArcviewerUrl } from '@/shared/arcviewer-url';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';
import { Time } from '@/shared/components/time';
import { cn } from '@/shared/format/helpers';
import { readStorageValue, writeStorageValue } from '@/shared/result/storage';

const showExtraInfoStorageKey = 'live-room:show-extra-info';
const liveRankSortStorageKey = 'live-room:live-rank-sort';

type RoomRosterMode = LiveMatchRoomControllerListRoomsItem['rosterMode'];
type AuthorizedPlayer = LiveTournamentRosterControllerListAuthorizedPlayersItem;
type RoomMemberPayload = LiveMatchRoomControllerSetRoomMembersPayload['members'][number];
type RoomDialog =
   | { kind: 'song' | 'player-picker' | 'team-picker' | 'start-confirm' | 'delete' }
   | { kind: 'prompt-history' | 'remove'; playerId: string }
   | { kind: 'prompt'; playerId: string; message: string }
   | { kind: 'bottify'; playerId: string | null; autoReady: boolean; erratic: boolean };

export function LiveRoomManagementPage({
   tournamentId,
   access,
   room: initialRoom,
   finalScores,
   authorizedPlayers,
   teams,
   options,
   liveConnectionUrl
}: {
   tournamentId: string;
   access: LiveMatchRoomControllerGetRoomViewResponse['access'];
   room: LiveMatchRoomControllerListRoomsItem;
   finalScores: LiveMatchRoomControllerGetRoomViewResponse['finalScores'];
   authorizedPlayers: AuthorizedPlayer[];
   teams: LiveTournamentRosterControllerListTeamsItem[];
   options: LiveMatchRoomControllerGetRoomViewResponse['options'];
   liveConnectionUrl: string | null;
}) {
   const t = useTranslations('live');
   const router = useRouter();
   const { user } = useAuth();
   const membersMutation = useActionMutation<LiveMatchRoomControllerSetRoomMembersResponse>();
   const songMutation = useActionMutation<LiveMatchRoomControllerSetRoomSongResponse>();
   const reopenMutation = useActionMutation<LiveMatchRoomControllerUpsertRoomResponse>();
   const commandMutation = useActionMutation();
   const [room, setRoom] = useState(initialRoom);
   const [countdownSeconds, setCountdownSeconds] = useState('10');
   const [forceStart, setForceStart] = useState(false);
   const [promptMessage, setPromptMessage] = useState('');
   const [promptTarget, setPromptTarget] = useState('all');
   const [dialog, setDialog] = useState<RoomDialog | null>(null);
   const [controlsOpen, setControlsOpen] = useState(false);
   const [chatOpen, setChatOpen] = useState(false);
   const [showExtraInfo, setShowExtraInfo] = useState(() => Result.unwrapOr(readStorageValue(showExtraInfoStorageKey), 'false') === 'true');
   const [liveSortByRank, setLiveSortByRank] = useState(() => Result.unwrapOr(readStorageValue(liveRankSortStorageKey), 'false') === 'true');
   const [nowMs, setNowMs] = useState(() => Date.now());
   const [resultsRefreshing, setResultsRefreshing] = useState(false);
   const pendingResultRefreshKey = useRef<string | null>(null);
   const refreshedResultKey = useRef<string | null>(null);
   const canManageRoomPlayers = access.permissions.includes('MANAGE_MATCH_ROOMS');
   const canPromptPlayers = access.permissions.includes('COORDINATE_MATCHES');
   const canCastMatches = access.permissions.includes('CAST_MATCHES');
   const canUseOrganizerSocket = canPromptPlayers || canCastMatches;
   const rosterMode = room.rosterMode;
   const roomPlayers = useMemo(() => getRoomPlayerDrafts(room.members, authorizedPlayers), [authorizedPlayers, room.members]);
   const roomPlayerIds = useMemo(() => new Set(roomPlayers.map((player) => player.playerId)), [roomPlayers]);
   const effectivePromptTarget = roomPlayerIds.has(promptTarget) ? promptTarget : 'all';
   const addedTeamIds = useMemo(() => getAddedTeamIds(teams, authorizedPlayers, roomPlayerIds), [authorizedPlayers, roomPlayerIds, teams]);
   const ludus = useLudus({
      enabled: Boolean(liveConnectionUrl && user),
      ludusBaseUrl: liveConnectionUrl,
      roomContext: 'TOURNAMENT',
      tournamentId,
      clientType: canUseOrganizerSocket ? 'ORGANIZER' : 'WEBSITE',
      targetMatchId: canUseOrganizerSocket ? room.matchId : undefined
   });
   const ludusRoom = useMemo(() => ludus.rooms.find((ludusRoom) => ludusRoom.matchId === room.matchId) ?? null, [ludus.rooms, room.matchId]);
   const roomScores = useMemo(() => ludus.scores.filter((score) => score.matchId === room.matchId), [ludus.scores, room.matchId]);
   const roomChatMessages = useMemo(
      () => ludus.chatMessages.filter((message) => message.matchId === room.matchId),
      [ludus.chatMessages, room.matchId]
   );
   const activeRoomCountdown = useMemo(
      () => ludus.roomCountdowns.find((countdown) => countdown.matchId === room.matchId && countdown.startTimeUnixMs > nowMs) ?? null,
      [ludus.roomCountdowns, nowMs, room.matchId]
   );
   const roomCountdownLabel = activeRoomCountdown
      ? t('countdownStatus', { count: Math.max(1, Math.ceil((activeRoomCountdown.startTimeUnixMs - nowMs) / 1000)) })
      : null;
   const managedPlayerRows = useMemo(
      () => getRoomPlayerRows(roomPlayers, room.members, ludusRoom, roomScores, t('connected'), roomCountdownLabel),
      [ludusRoom, room.members, roomCountdownLabel, roomPlayers, roomScores, t]
   );
   const activePlayerRows = managedPlayerRows.filter((player) => player.active);
   const bottifiablePlayerRows = activePlayerRows.filter((player) => !player.isBot);
   const unreadyPlayerRows = activePlayerRows.filter((player) => player.readyState !== 'READY');
   const roomPlayback = useMemo(() => getRoomPlayback(ludusRoom, roomScores, nowMs), [ludusRoom, nowMs, roomScores]);
   const ludusErrorLabel =
      ludus.error?.kind === 'not-configured'
         ? t('liveServiceUnavailableDescription')
         : ludus.error?.kind === 'socket-error'
           ? t('liveSocketErrorDescription')
           : ludus.error?.message;
   const roomStatusLabel =
      ludusErrorLabel ??
      roomCountdownLabel ??
      (roomPlayback.playing
         ? `${t('roomStatusPlaying')}${roomPlayback.songPositionMs == null ? '' : ` (${formatSongPosition(roomPlayback.songPositionMs)})`}`
         : t('roomStatusIdle'));
   const promptResponsesByPlayer = useMemo(
      () => getPromptResponsesByPlayer(room.matchId, ludus.promptResponses),
      [ludus.promptResponses, room.matchId]
   );
   const dialogPlayer = dialog && 'playerId' in dialog ? (managedPlayerRows.find((row) => row.playerId === dialog.playerId) ?? null) : null;
   const dialogPlayerName = dialogPlayer ? getRoomPlayerName(dialogPlayer) : '-';
   const liveScoreKey = useMemo(
      () =>
         roomScores
            .map((score) => `${score.playerId}:${score.sourceStreamId}:${score.sourceSequence}`)
            .sort()
            .join('|'),
      [roomScores]
   );
   const pending = membersMutation.isPending || songMutation.isPending || reopenMutation.isPending || commandMutation.isPending;

   useEffect(() => {
      setRoom(initialRoom);
   }, [initialRoom]);

   useEffect(() => {
      if (ludus.roomCountdowns.some((countdown) => countdown.matchId === room.matchId)) {
         setNowMs(Date.now());
      }
   }, [ludus.roomCountdowns, room.matchId]);

   useEffect(() => {
      const intervalMs = activeRoomCountdown ? 250 : roomPlayback.playing ? 1000 : 30_000;
      const intervalId = window.setInterval(() => setNowMs(Date.now()), intervalMs);
      return () => window.clearInterval(intervalId);
   }, [activeRoomCountdown, roomPlayback.playing]);

   useEffect(() => {
      if (liveScoreKey) {
         pendingResultRefreshKey.current = liveScoreKey;
         setResultsRefreshing(false);
         return;
      }

      const refreshKey = pendingResultRefreshKey.current;
      if (!refreshKey || refreshedResultKey.current === refreshKey || roomPlayback.playing) return;

      const timeoutId = window.setTimeout(() => {
         refreshedResultKey.current = refreshKey;
         setResultsRefreshing(true);
         void router.invalidate().finally(() => setResultsRefreshing(false));
      }, 1500);

      return () => window.clearTimeout(timeoutId);
   }, [liveScoreKey, roomPlayback.playing, router]);

   useEffect(() => {
      function handleRoomMenuShortcut(event: KeyboardEvent) {
         if (!(event.metaKey || event.ctrlKey)) return;

         if (event.key === 'Backspace') {
            event.preventDefault();
            void router.navigate({ to: '/live/$tournamentId/rooms', params: { tournamentId } });
            return;
         }

         if (event.key.toLowerCase() !== 'b' && event.key.toLowerCase() !== 'm') return;

         event.preventDefault();
         setControlsOpen((open) => !open);
      }

      document.addEventListener('keydown', handleRoomMenuShortcut);
      return () => document.removeEventListener('keydown', handleRoomMenuShortcut);
   }, [router, tournamentId]);

   function closeDialog() {
      setDialog(null);
   }

   function dismissDialog(open: boolean) {
      if (!open) setDialog(null);
   }

   function addPlayer(selection: AuthorizedPlayer) {
      if (roomPlayerIds.has(selection.playerId)) {
         toast.error(t('playerAlreadyInRoom'));
         return;
      }

      persistRoomPlayers([...roomPlayers, toRoomPlayerDraft(selection)], rosterMode, t('roomPlayersSaved'));
   }

   function addTeam(team: LiveTournamentRosterControllerListTeamsItem) {
      const teamPlayers = authorizedPlayers.filter((player) => player.teamId === team.id);
      if (teamPlayers.length === 0) {
         toast.error(t('noTeamPlayers'));
         return;
      }

      const newPlayers = teamPlayers.filter((player) => !roomPlayerIds.has(player.playerId)).map(toRoomPlayerDraft);
      persistRoomPlayers([...roomPlayers, ...newPlayers], rosterMode, t('roomPlayersSaved'), closeDialog);
   }

   function persistRoomPlayers(nextRoomPlayers: RoomPlayerDraft[], nextRosterMode: RoomRosterMode, successLabel: string, onSuccess?: () => void) {
      membersMutation.run(
         () =>
            setLiveRoomMembers(tournamentId, room.matchId, {
               members: toRoomMemberPayload(nextRoomPlayers, room.members),
               activePlayerIds: nextRoomPlayers.filter((player) => player.active).map((player) => player.playerId),
               rosterMode: nextRosterMode
            }),
         successLabel,
         t('membersSaveFailed'),
         (nextRoom) => {
            setRoom(nextRoom);
            onSuccess?.();
         }
      );
   }

   function setRosterModeValue(value: string) {
      const nextRosterMode = options.roomRosterModes.find((mode) => mode === value);
      if (nextRosterMode && nextRosterMode !== rosterMode) {
         persistRoomPlayers(roomPlayers, nextRosterMode, t('roomPlayersSaved'));
      }
   }

   function setPlayerActive(playerId: string, active: boolean) {
      persistRoomPlayers(
         roomPlayers.map((player) => (player.playerId === playerId ? { ...player, active } : player)),
         rosterMode,
         active ? t('playerMarkedActive') : t('playerMarkedInactive')
      );
   }

   function openBottifyAll() {
      if (bottifiablePlayerRows.length === 0) {
         toast.error(t('noPlayersToBottify'));
         return;
      }

      setDialog({ kind: 'bottify', playerId: null, autoReady: true, erratic: false });
   }

   function changeSong(song: LiveMatchRoomControllerSetRoomSongPayload) {
      songMutation.run(
         () => setLiveRoomSong(tournamentId, room.matchId, song),
         t('songLoadQueued'),
         t('songLoadFailed'),
         (result) => setRoom(result.room)
      );
   }

   function closeRoom() {
      commandMutation.runKeyed(
         'close',
         () => closeLiveRoom(tournamentId, room.matchId),
         t('roomClosed'),
         t('roomCloseFailed'),
         () => {
            const closedAt = new Date().toISOString();
            setRoom((current) => ({ ...current, state: 'CLOSED', closedAt, updatedAt: closedAt }));
         }
      );
   }

   function reopenRoom() {
      reopenMutation.run(
         () =>
            upsertLiveRoom(tournamentId, {
               matchId: room.matchId,
               rosterMode,
               members: toRoomMemberPayload(roomPlayers, room.members),
               activePlayerIds: roomPlayers.filter((player) => player.active).map((player) => player.playerId)
            }),
         t('roomReopened'),
         t('roomReopenFailed'),
         setRoom
      );
   }

   function removeRoom() {
      commandMutation.runKeyed(
         'delete',
         () => deleteLiveRoom(tournamentId, room.matchId),
         t('roomDeleted'),
         t('roomDeleteFailed'),
         () => {
            void router.invalidate().then(() => router.navigate({ to: '/live/$tournamentId/rooms', params: { tournamentId } }));
         }
      );
   }

   function requestStartMap() {
      if (unreadyPlayerRows.length > 0) {
         setDialog({ kind: 'start-confirm' });
         return;
      }

      startMap();
   }

   function startMap() {
      const seconds = Number(countdownSeconds);
      const countdownMs = forceStart ? 0 : Math.max(0, Math.min(120, Number.isFinite(seconds) ? seconds : 0)) * 1000;

      commandMutation.runKeyed(
         'start',
         () => startLiveRoomMap(tournamentId, room.matchId, { withSync: true, countdownMs, forceStart }),
         t('startCommandSent'),
         t('commandFailed'),
         closeDialog
      );
   }

   function stopMap() {
      commandMutation.runKeyed('stop', () => returnLiveRoomToMenu(tournamentId, room.matchId), t('returnCommandSent'), t('commandFailed'));
   }

   function sendPrompt(playerIds: string[], rawMessage: string, onSuccess: () => void) {
      const message = rawMessage.trim();
      if (!message) {
         toast.error(t('promptRequired'));
         return;
      }

      if (playerIds.length === 0) {
         toast.error(t('noRoomPlayers'));
         return;
      }

      commandMutation.runKeyed(
         'prompt',
         () =>
            promptLiveRoom(tournamentId, room.matchId, {
               playerIds,
               title: t('readyCheck'),
               message,
               primaryText: t('yes'),
               secondaryText: t('no')
            }),
         t('promptSent'),
         t('promptFailed'),
         onSuccess
      );
   }

   function sendRoomChatMessage(message: string) {
      const text = message.trim();
      if (!text) {
         toast.error(t('roomChatMessageRequired'));
         return false;
      }

      if (!ludus.sendChatMessage(room.matchId, text, user?.name)) {
         toast.error(t('roomChatUnavailable'));
         return false;
      }
      return true;
   }

   function submitBottify(bottify: Extract<RoomDialog, { kind: 'bottify' }>) {
      const payload = { autoReady: bottify.autoReady, erratic: bottify.erratic };

      if (bottify.playerId) {
         const { playerId } = bottify;
         commandMutation.runKeyed(
            'bottify',
            () => bottifyLivePlayer(tournamentId, room.matchId, playerId, payload),
            t('bottifyQueued'),
            t('bottifyFailed'),
            closeDialog
         );
         return;
      }

      const playerIds = bottifiablePlayerRows.map((player) => player.playerId);
      if (playerIds.length === 0) {
         toast.error(t('noPlayersToBottify'));
         return;
      }

      commandMutation.runKeyed(
         'bottify-all',
         () => bottifyLivePlayers(tournamentId, room.matchId, playerIds, payload),
         t('bottifyAllQueued'),
         t('bottifyAllFailed'),
         closeDialog
      );
   }

   function unbottifyPlayer(playerId: string) {
      commandMutation.runKeyed(
         'unbottify',
         () => unbottifyLivePlayer(tournamentId, room.matchId, playerId),
         t('unbottifyQueued'),
         t('unbottifyFailed')
      );
   }

   function formatPromptAge(respondedAtUnixMs: number) {
      const elapsedSeconds = Math.max(0, Math.floor((nowMs - respondedAtUnixMs) / 1000));
      if (elapsedSeconds < 10) return t('justNow');
      if (elapsedSeconds < 60) return t('secondsAgo', { count: elapsedSeconds });

      const elapsedMinutes = Math.floor(elapsedSeconds / 60);
      if (elapsedMinutes < 60) return t('minutesAgo', { count: elapsedMinutes });

      const elapsedHours = Math.floor(elapsedMinutes / 60);
      if (elapsedHours < 24) return t('hoursAgo', { count: elapsedHours });

      return t('daysAgo', { count: Math.floor(elapsedHours / 24) });
   }

   function renderLastPromptResponse(player: LiveRoomPlayerListRow) {
      const latestResponse = promptResponsesByPlayer.get(player.playerId)?.[0];
      if (!latestResponse) return '-';

      return (
         <Button type="button" variant="link" size="bare" onClick={() => setDialog({ kind: 'prompt-history', playerId: player.playerId })}>
            <span className="text-xs">
               {latestResponse.accepted ? t('promptResponseYes') : t('promptResponseNo')} ({formatPromptAge(latestResponse.respondedAtUnixMs)})
            </span>
         </Button>
      );
   }

   function renderPlayerActions(player: LiveRoomPlayerListRow) {
      const arcviewerUrl = canCastMatches ? getLivePlayerArcviewerUrl(player, tournamentId, ludusRoom) : null;
      if (!arcviewerUrl && !canPromptPlayers && !canManageRoomPlayers) return null;

      return (
         <DropdownMenu>
            <DropdownMenuTrigger render={<Button type="button" variant="ghost-icon" size="icon-sm" disabled={pending} title={t('playerActions')} />}>
               <MoreHorizontal data-icon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
               <DropdownMenuGroup>
                  {arcviewerUrl ? (
                     <DropdownMenuItem render={<a href={arcviewerUrl} target="_blank" rel="noopener noreferrer" />}>
                        <Play />
                        {t('watchLivePlayer')}
                     </DropdownMenuItem>
                  ) : null}
                  {canPromptPlayers ? (
                     <>
                        <DropdownMenuItem onClick={() => setDialog({ kind: 'prompt', playerId: player.playerId, message: '' })} disabled={pending}>
                           <MessageSquare />
                           {t('promptPlayer')}
                        </DropdownMenuItem>
                        {player.isBot ? (
                           <DropdownMenuItem onClick={() => unbottifyPlayer(player.playerId)} disabled={pending}>
                              <RotateCcw />
                              {t('unbottifyPlayer')}
                           </DropdownMenuItem>
                        ) : (
                           <DropdownMenuItem
                              onClick={() => setDialog({ kind: 'bottify', playerId: player.playerId, autoReady: true, erratic: false })}
                              disabled={pending}
                           >
                              <Bot />
                              {t('bottifyPlayer')}
                           </DropdownMenuItem>
                        )}
                     </>
                  ) : null}
                  {canManageRoomPlayers ? (
                     <>
                        <DropdownMenuItem onClick={() => setPlayerActive(player.playerId, !player.active)} disabled={pending}>
                           {player.active ? <UserX /> : <UserCheck />}
                           {player.active ? t('markPlayerInactive') : t('markPlayerActive')}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                           variant="destructive"
                           onClick={() => setDialog({ kind: 'remove', playerId: player.playerId })}
                           disabled={pending}
                        >
                           <Trash2 />
                           {t('removePlayerFromRoom')}
                        </DropdownMenuItem>
                     </>
                  ) : null}
               </DropdownMenuGroup>
            </DropdownMenuContent>
         </DropdownMenu>
      );
   }

   return (
      <div className="relative z-10 flex h-[calc(100dvh-var(--content-offset-top)-var(--content-offset-bottom))] w-full flex-col gap-3 overflow-x-hidden overflow-y-auto px-3 py-3 md:px-4 lg:h-dvh">
         <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
            <div className="-ml-2 flex max-w-full flex-wrap items-start gap-x-2 gap-y-1 text-left">
               <Link
                  to="/live/$tournamentId/rooms"
                  params={{ tournamentId }}
                  className="focus-visible:border-ring focus-visible:ring-ring/50 group grid max-w-full min-w-0 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 rounded-md px-2 py-1 transition-colors focus-visible:ring-3 focus-visible:outline-hidden"
               >
                  <ArrowLeft
                     data-icon
                     className="text-muted-foreground group-hover:text-primary group-focus-visible:text-primary transition-colors"
                  />
                  <span className="flex min-w-0 flex-col">
                     <span className="group-hover:text-primary group-focus-visible:text-primary truncate text-xl font-semibold tracking-tight transition-colors sm:text-2xl">
                        {room.matchId}
                     </span>
                     <span className="text-muted-foreground group-hover:text-primary group-focus-visible:text-primary font-medium transition-colors">
                        {t('backToRooms')}
                     </span>
                  </span>
               </Link>
               <span className="mt-1.5 flex min-w-0 items-center gap-1.5">
                  <span className="sr-only">{t('roomCode')}</span>
                  <LiveRoomCodePill roomCode={room.inviteCode} />
               </span>
            </div>

            <div className="flex w-full flex-wrap items-end justify-end gap-2 xl:w-auto">
               <Button type="button" variant="outline" onClick={() => setDialog({ kind: 'player-picker' })} disabled={pending}>
                  <UserPlus data-icon="inline-start" />
                  {t('addPlayer')}
               </Button>
               <Button type="button" variant="outline" onClick={() => setDialog({ kind: 'team-picker' })} disabled={pending}>
                  <Users data-icon="inline-start" />
                  {t('addTeam')}
               </Button>
               <LiveRoomChatSheet
                  open={chatOpen}
                  onOpenChangeAction={setChatOpen}
                  messages={roomChatMessages}
                  disabled={!ludus.canSendChat}
                  onSendAction={sendRoomChatMessage}
               />
               <LiveRoomControlsSheet
                  open={controlsOpen}
                  room={room}
                  roomPlayers={roomPlayers}
                  pending={pending}
                  pendingAction={songMutation.isPending ? 'song' : commandMutation.pendingKey}
                  canPromptPlayers={canPromptPlayers}
                  bottifiablePlayerCount={bottifiablePlayerRows.length}
                  countdownSeconds={countdownSeconds}
                  forceStart={forceStart}
                  promptTarget={effectivePromptTarget}
                  promptMessage={promptMessage}
                  onOpenChangeAction={setControlsOpen}
                  onCountdownSecondsChangeAction={setCountdownSeconds}
                  onForceStartChangeAction={setForceStart}
                  onPromptTargetChangeAction={setPromptTarget}
                  onPromptMessageChangeAction={setPromptMessage}
                  onOpenSongDialogAction={() => setDialog({ kind: 'song' })}
                  onRequestStartMapAction={requestStartMap}
                  onStopMapAction={stopMap}
                  onSendPromptAction={() =>
                     sendPrompt(
                        effectivePromptTarget === 'all' ? roomPlayers.map((player) => player.playerId) : [effectivePromptTarget],
                        promptMessage,
                        () => setPromptMessage('')
                     )
                  }
                  onOpenBottifyAllAction={openBottifyAll}
                  onCloseRoomAction={closeRoom}
                  onReopenRoomAction={reopenRoom}
                  onOpenDeleteDialogAction={() => setDialog({ kind: 'delete' })}
               />
            </div>
         </div>
         <Separator variant="fade" />

         {!user ? (
            <Alert>
               <AlertTitle>{t('signInRequired')}</AlertTitle>
               <AlertDescription>{t('signInRequiredDescription')}</AlertDescription>
            </Alert>
         ) : null}

         <div className="flex items-center justify-between gap-3">
            <p className="text-muted-foreground flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm">
               <span>
                  <span className="text-foreground font-medium">{t('status')}:</span>{' '}
                  <span className={cn(ludusErrorLabel != null && 'text-destructive')}>{roomStatusLabel}</span>
               </span>
               <span>
                  <span className="text-foreground font-medium">{t('participation')}:</span>{' '}
                  {t('activeInactiveSummary', { active: activePlayerRows.length, inactive: managedPlayerRows.length - activePlayerRows.length })}
               </span>
            </p>
            <DropdownMenu>
               <DropdownMenuTrigger render={<Button type="button" variant="secondary" size="icon-sm" title={t('roomTableSettings')} />}>
                  <Settings data-icon />
                  <span className="sr-only">{t('roomTableSettings')}</span>
               </DropdownMenuTrigger>
               <DropdownMenuContent align="end">
                  <DropdownMenuGroup>
                     <DropdownMenuLabel>{t('roomMode')}</DropdownMenuLabel>
                     <DropdownMenuRadioGroup value={rosterMode} onValueChange={setRosterModeValue}>
                        <DropdownMenuRadioItem value="TEAM" disabled={membersMutation.isPending}>
                           {t('teamMode')}
                        </DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="FLAT" disabled={membersMutation.isPending}>
                           {t('flatMode')}
                        </DropdownMenuRadioItem>
                     </DropdownMenuRadioGroup>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                     <DropdownMenuLabel>{t('displayOptions')}</DropdownMenuLabel>
                     <DropdownMenuCheckboxItem
                        checked={showExtraInfo}
                        onCheckedChange={(checked) => {
                           setShowExtraInfo(checked);
                           writeStorageValue(showExtraInfoStorageKey, String(checked));
                        }}
                     >
                        {t('extraInfo')}
                     </DropdownMenuCheckboxItem>
                     <DropdownMenuCheckboxItem
                        checked={liveSortByRank}
                        onCheckedChange={(checked) => {
                           setLiveSortByRank(checked);
                           writeStorageValue(liveRankSortStorageKey, String(checked));
                        }}
                     >
                        {t('liveRankSort')}
                     </DropdownMenuCheckboxItem>
                  </DropdownMenuGroup>
               </DropdownMenuContent>
            </DropdownMenu>
         </div>

         <div className="flex min-h-0 flex-col gap-3">
            <LiveRoomPlayerList
               rows={managedPlayerRows}
               mode={rosterMode}
               showExtraInfo={showExtraInfo}
               sortMode={liveSortByRank ? 'song-rank' : 'name'}
               renderLastPromptResponse={renderLastPromptResponse}
               rowAction={canManageRoomPlayers || canPromptPlayers || canCastMatches ? renderPlayerActions : undefined}
            />

            <section className="flex min-h-0 flex-col gap-2">
               <div className="flex items-center justify-between gap-3">
                  <h2 className="text-muted-foreground text-sm font-semibold">{t('recentResults')}</h2>
                  {resultsRefreshing ? (
                     <span className="text-muted-foreground flex items-center gap-1 text-xs">
                        <Loader2 className="size-3 animate-spin" />
                        {t('syncingResults')}
                     </span>
                  ) : null}
               </div>
               <LiveRoomFinalScoresTable scores={finalScores} />
            </section>
         </div>

         <Dialog open={dialog?.kind === 'prompt-history' && dialogPlayer != null} onOpenChange={dismissDialog}>
            <DialogContent className="max-w-xl">
               <DialogHeader>
                  <DialogTitle>{t('promptResponseHistoryForPlayer', { player: dialogPlayerName })}</DialogTitle>
               </DialogHeader>
               <LiveTableShell className="max-h-96">
                  <Table>
                     <TableHeader>
                        <TableRow>
                           <TableHead>{t('readyCheck')}</TableHead>
                           <TableHead>{t('response')}</TableHead>
                           <TableHead>{t('respondedAt')}</TableHead>
                        </TableRow>
                     </TableHeader>
                     <TableBody>
                        {(dialogPlayer ? (promptResponsesByPlayer.get(dialogPlayer.playerId) ?? []) : []).map((response) => (
                           <TableRow key={`${response.commandId}-${response.respondedAtUnixMs}`}>
                              <TableCell className="max-w-80 break-words whitespace-normal">{response.promptMessage}</TableCell>
                              <TableCell>{response.accepted ? t('promptResponseYes') : t('promptResponseNo')}</TableCell>
                              <TableCell>
                                 <Time date={response.respondedAtUnixMs} short />
                              </TableCell>
                           </TableRow>
                        ))}
                     </TableBody>
                  </Table>
               </LiveTableShell>
            </DialogContent>
         </Dialog>

         <ConfirmDialog
            open={dialog?.kind === 'prompt' && dialogPlayer != null}
            onOpenChangeAction={dismissDialog}
            title={t('promptPlayer')}
            description={t('promptPlayerDescription', { player: dialogPlayerName })}
            confirmLabel={t('sendPrompt')}
            pending={commandMutation.isPendingKey('prompt')}
            textInput={{
               label: t('promptPlayerMessage'),
               value: dialog?.kind === 'prompt' ? dialog.message : '',
               onValueChangeAction: (message) => setDialog((current) => (current?.kind === 'prompt' ? { ...current, message } : current)),
               placeholder: t('promptPlaceholder'),
               required: true,
               disabled: commandMutation.isPendingKey('prompt')
            }}
            onConfirmAction={() => {
               if (dialog?.kind === 'prompt') sendPrompt([dialog.playerId], dialog.message, closeDialog);
            }}
         />

         <ConfirmDialog
            open={dialog?.kind === 'remove' && dialogPlayer != null}
            onOpenChangeAction={dismissDialog}
            title={t('removePlayerFromRoom')}
            description={t('removePlayerFromRoomDescription', { player: dialogPlayerName })}
            confirmLabel={t('removePlayerFromRoom')}
            variant="destructive"
            pending={membersMutation.isPending}
            onConfirmAction={() => {
               if (dialog?.kind !== 'remove') return;
               const { playerId } = dialog;
               persistRoomPlayers(
                  roomPlayers.filter((player) => player.playerId !== playerId),
                  rosterMode,
                  t('playerRemovedFromRoom'),
                  closeDialog
               );
            }}
         />

         <BottifyDialog
            dialog={dialog?.kind === 'bottify' && (dialog.playerId == null || dialogPlayer != null) ? dialog : null}
            playerName={dialogPlayerName}
            playerCount={bottifiablePlayerRows.length}
            pending={commandMutation.isPendingKey('bottify') || commandMutation.isPendingKey('bottify-all')}
            onChangeAction={setDialog}
            onSubmitAction={submitBottify}
         />

         <ConfirmDialog
            open={dialog?.kind === 'start-confirm'}
            onOpenChangeAction={dismissDialog}
            title={t('startMapNotReadyTitle')}
            description={t('startMapNotReadyDescription', { count: unreadyPlayerRows.length })}
            confirmLabel={t('startAnyway')}
            pending={commandMutation.isPendingKey('start')}
            onConfirmAction={startMap}
         >
            <div className="flex flex-col gap-2">
               <p className="text-sm font-medium">{t('startMapNotReadyPlayers')}</p>
               <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto text-sm">
                  {unreadyPlayerRows.map((player) => (
                     <li key={player.playerId} className="flex min-w-0 items-center justify-between gap-3 rounded-md border px-3 py-2">
                        <div className="min-w-0 flex-1">
                           <LivePlayerCell player={player.player} unknownLabel={t('unknownPlayer')} isBot={player.isBot} />
                        </div>
                        <span className="text-muted-foreground shrink-0">{player.readyState === 'AFK' ? t('afk') : t('notReady')}</span>
                     </li>
                  ))}
               </ul>
            </div>
         </ConfirmDialog>

         <ConfirmDialog
            open={dialog?.kind === 'delete'}
            onOpenChangeAction={dismissDialog}
            title={t('deleteRoom')}
            description={t('deleteRoomDescription', { room: room.matchId })}
            confirmLabel={t('deleteRoom')}
            variant="destructive"
            pending={commandMutation.isPendingKey('delete')}
            confirmationText={room.matchId}
            onConfirmAction={removeRoom}
         />

         <LiveSongSelectDialog
            open={dialog?.kind === 'song'}
            pending={songMutation.isPending}
            onOpenChangeAction={dismissDialog}
            onSelectAction={changeSong}
         />

         <LiveTournamentPlayerSelectDialog
            open={dialog?.kind === 'player-picker'}
            onOpenChangeAction={dismissDialog}
            onSelectAction={addPlayer}
            players={authorizedPlayers}
            disabledPlayerIds={roomPlayerIds}
            title={t('addRoomPlayer')}
         />
         <LiveTournamentTeamSelectDialog
            open={dialog?.kind === 'team-picker'}
            onOpenChangeAction={dismissDialog}
            onSelectAction={addTeam}
            teams={teams}
            disabledTeamIds={addedTeamIds}
            title={t('addRoomTeam')}
         />
      </div>
   );
}

function BottifyDialog({
   dialog,
   playerName,
   playerCount,
   pending,
   onChangeAction,
   onSubmitAction
}: {
   dialog: Extract<RoomDialog, { kind: 'bottify' }> | null;
   playerName: string;
   playerCount: number;
   pending: boolean;
   onChangeAction: (dialog: RoomDialog | null) => void;
   onSubmitAction: (dialog: Extract<RoomDialog, { kind: 'bottify' }>) => void;
}) {
   const t = useTranslations('live');
   const tc = useTranslations('common');
   const [shown, setShown] = useState(dialog);
   if (dialog && dialog !== shown) setShown(dialog);
   const single = shown?.playerId != null;
   const title = single ? t('bottifyPlayer') : t('bottifyAllPlayers');

   return (
      <Dialog open={dialog != null} onOpenChange={(open) => !open && onChangeAction(null)}>
         <DialogContent className="max-w-md">
            <DialogHeader>
               <DialogTitle>{title}</DialogTitle>
               <DialogDescription>
                  {single ? t('bottifyPlayerDescription', { player: playerName }) : t('bottifyAllPlayersDescription', { count: playerCount })}
               </DialogDescription>
            </DialogHeader>
            {shown ? (
               <>
                  <CheckboxRow
                     label={t('bottifyAutoReady')}
                     checked={shown.autoReady}
                     onCheckedChangeAction={(autoReady) => onChangeAction({ ...shown, autoReady })}
                     disabled={pending}
                  />
                  <CheckboxRow
                     label={t('bottifyErratic')}
                     checked={shown.erratic}
                     onCheckedChangeAction={(erratic) => onChangeAction({ ...shown, erratic })}
                     disabled={pending}
                  />
                  <DialogFooter>
                     <Button type="button" variant="outline" onClick={() => onChangeAction(null)} disabled={pending}>
                        {tc('cancel')}
                     </Button>
                     <Button type="button" onClick={() => onSubmitAction(shown)} disabled={pending || (!single && playerCount === 0)}>
                        {pending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : null}
                        {title}
                     </Button>
                  </DialogFooter>
               </>
            ) : null}
         </DialogContent>
      </Dialog>
   );
}

function getRoomPlayerDrafts(members: RoomMember[], authorizedPlayers: AuthorizedPlayer[]): RoomPlayerDraft[] {
   const authorizedPlayersById = new Map(authorizedPlayers.map((player) => [player.playerId, player]));

   return members.flatMap((member) => {
      if (member.role !== 'PLAYER') return [];
      const authorizedPlayer = authorizedPlayersById.get(member.playerId);

      return [
         {
            playerId: member.playerId,
            player: authorizedPlayer?.player ?? null,
            teamName: authorizedPlayer?.teamName ?? null,
            active: member.active ?? true
         }
      ];
   });
}

function toRoomPlayerDraft(player: AuthorizedPlayer): RoomPlayerDraft {
   return { playerId: player.playerId, player: player.player, teamName: player.teamName, active: true };
}

function toRoomMemberPayload(players: RoomPlayerDraft[], currentMembers: RoomMember[]) {
   const playerIds = new Set(players.map((player) => player.playerId));

   return [
      ...players.map((player): RoomMemberPayload => ({ playerId: player.playerId, role: 'PLAYER' })),
      ...currentMembers
         .filter((member) => member.role !== 'PLAYER' && !playerIds.has(member.playerId))
         .map((member) => ({ playerId: member.playerId, role: member.role }))
   ];
}

function getPromptResponsesByPlayer(matchId: string, responses: LudusPromptResponse[]) {
   const responsesByPlayer = new Map<string, LudusPromptResponse[]>();
   const roomResponses = responses
      .filter((response) => response.matchId === matchId)
      .toSorted((left, right) => right.respondedAtUnixMs - left.respondedAtUnixMs);

   for (const response of roomResponses) {
      responsesByPlayer.set(response.playerId, [...(responsesByPlayer.get(response.playerId) ?? []), response]);
   }

   return responsesByPlayer;
}

function getRoomPlayerName(player: LiveRoomPlayerListRow) {
   const name = player.player?.name ?? 'Player';
   return player.isBot ? `${name} [BOT]` : name;
}

function getLivePlayerArcviewerUrl(player: LiveRoomPlayerListRow, tournamentId: string, ludusRoom: LudusRoomState | null) {
   if (!ludusRoom || !player.member?.connected || (player.playState !== 'PLAYING' && player.playState !== 'IN_GAME')) return null;

   return getArcviewerUrl({ playerId: player.member.playerId, tournamentId, roomId: ludusRoom.roomId });
}

function formatSongPosition(ms: number) {
   if (!Number.isFinite(ms)) return '-';
   const seconds = Math.max(0, Math.floor(ms / 1000));
   return `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, '0')}`;
}
