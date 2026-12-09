'use client';

import { Fragment, type ReactNode } from 'react';

import { useTranslations } from 'use-intl';

import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { LiveRowActions, LiveTableShell } from '@/modules/live/components/live-ui';
import type { RoomMember } from '@/modules/live/lib/room-management';
import type { LudusRoomPlayerState } from '@/modules/live/ludus/packets/protobuf';
import { PlayerLink } from '@/modules/player/shared/player-link';
import type { LiveMatchRoomControllerListRoomsItem, LiveTournamentRosterControllerListAuthorizedPlayersItem } from '@/shared/api/generated/ApiParams';
import { Time } from '@/shared/components/time';
import { formatAccuracy, formatNumber } from '@/shared/format/helpers';
import { formatEnumLabel } from '@/shared/format/strings';

type LivePlayerIdentity = NonNullable<LiveTournamentRosterControllerListAuthorizedPlayersItem['player']>;
type LiveRoomPlayState = RoomMember['playState'] | LudusRoomPlayerState['playState'];

export type LiveRoomPlayerListRow = {
   playerId: string;
   player: LivePlayerIdentity | null;
   teamName: string | null;
   member: RoomMember | null;
   active: boolean;
   isBot: boolean;
   stateLabel: string | undefined;
   playState: LiveRoomPlayState | undefined;
   downloadState: RoomMember['downloadState'] | undefined;
   readyState: LudusRoomPlayerState['readyState'];
   errorMessage: string | undefined;
   score: { rank: number | null; score: number; accuracy: number | null; combo: number | null; notesMissed: number } | null;
};

type SortMode = 'name' | 'song-rank';

export function LivePlayerCell({ player, unknownLabel, isBot }: { player: LivePlayerIdentity | null; unknownLabel: string; isBot?: boolean }) {
   return (
      <div className="flex min-w-0 flex-col">
         {player ? (
            <PlayerLink player={isBot ? { ...player, name: `${player.name} [BOT]` } : player} withPFP />
         ) : (
            <span className="truncate font-medium">{isBot ? `${unknownLabel} [BOT]` : unknownLabel}</span>
         )}
      </div>
   );
}

export function LiveRoomPlayerList({
   rows,
   mode,
   showExtraInfo,
   sortMode,
   renderLastPromptResponse,
   rowAction
}: {
   rows: LiveRoomPlayerListRow[];
   mode: LiveMatchRoomControllerListRoomsItem['rosterMode'];
   showExtraInfo: boolean;
   sortMode: SortMode;
   renderLastPromptResponse: (row: LiveRoomPlayerListRow) => ReactNode;
   rowAction?: (row: LiveRoomPlayerListRow) => ReactNode;
}) {
   const t = useTranslations('live');
   const tc = useTranslations('common');
   const groups = groupRows(rows, mode, t('noTeam'), sortMode);
   const showRank = groups.some((group) => group.rows.some((row) => row.displayRank != null));
   const colSpan = 6 + Number(showRank) + (showExtraInfo ? 3 : 0);

   return (
      <LiveTableShell className="max-h-[72dvh] min-h-[34rem] shrink-0">
         <Table>
            <TableHeader sticky>
               <TableRow>
                  {showRank ? (
                     <TableHead className="w-14">
                        <span className="sr-only">{t('rank')}</span>
                     </TableHead>
                  ) : null}
                  <TableHead>{t('player')}</TableHead>
                  <TableHead>{t('state')}</TableHead>
                  <TableHead>{tc('accuracy')}</TableHead>
                  {showExtraInfo ? (
                     <>
                        <TableHead>{t('score')}</TableHead>
                        <TableHead>{t('combo')}</TableHead>
                        <TableHead>{tc('misses')}</TableHead>
                     </>
                  ) : null}
                  <TableHead>{t('participation')}</TableHead>
                  <TableHead>{t('lastPromptResponse')}</TableHead>
                  <TableHead>{t('lastSeen')}</TableHead>
               </TableRow>
            </TableHeader>
            <TableBody>
               {groups.length > 0 ? (
                  groups.map((group) => (
                     <Fragment key={group.key}>
                        {group.name ? (
                           <TableRow>
                              <TableCell colSpan={colSpan} variant="section">
                                 {group.name}
                              </TableCell>
                           </TableRow>
                        ) : null}
                        {group.rows.map(({ row, displayRank }) => {
                           const action = rowAction?.(row);

                           return (
                              <TableRow key={row.playerId} className="group/row">
                                 {showRank ? <TableCell className="w-14">{displayRank == null ? '-' : `#${displayRank}`}</TableCell> : null}
                                 <TableCell className="max-w-72 min-w-56">
                                    <div className="flex min-w-0 items-center gap-2">
                                       <div className="min-w-0 flex-1">
                                          <LivePlayerCell player={row.player} unknownLabel={t('unknownPlayer')} isBot={row.isBot} />
                                       </div>
                                       {action ? <LiveRowActions>{action}</LiveRowActions> : null}
                                    </div>
                                 </TableCell>
                                 <TableCell>{row.stateLabel ?? <ConnectionState row={row} />}</TableCell>
                                 <TableCell>{row.score?.accuracy == null ? '-' : formatAccuracy(row.score.accuracy * 100)}</TableCell>
                                 {showExtraInfo ? (
                                    <>
                                       <TableCell>{row.score ? formatNumber(row.score.score) : '-'}</TableCell>
                                       <TableCell>{row.score?.combo == null ? '-' : formatNumber(row.score.combo)}</TableCell>
                                       <TableCell>{row.score ? formatNumber(row.score.notesMissed) : '-'}</TableCell>
                                    </>
                                 ) : null}
                                 <TableCell>
                                    <Badge variant={row.active ? 'stat-success' : 'secondary'}>{row.active ? t('active') : t('inactive')}</Badge>
                                 </TableCell>
                                 <TableCell>{renderLastPromptResponse(row)}</TableCell>
                                 <TableCell>
                                    {row.member && (row.member.connected || row.member.lastSeenAt > row.member.joinedAt) ? (
                                       <Time date={row.member.lastSeenAt} short />
                                    ) : (
                                       '-'
                                    )}
                                 </TableCell>
                              </TableRow>
                           );
                        })}
                     </Fragment>
                  ))
               ) : (
                  <TableRow>
                     <TableCell colSpan={colSpan} variant="empty">
                        {t('noRoomPlayers')}
                     </TableCell>
                  </TableRow>
               )}
            </TableBody>
         </Table>
      </LiveTableShell>
   );
}

function ConnectionState({ row }: { row: LiveRoomPlayerListRow }) {
   const t = useTranslations('live');
   if (!row.member?.connected) return t('notConnected');

   const playState = row.playState ?? row.member.playState;
   const downloadState = row.downloadState ?? row.member.downloadState;
   const details = [getPlayStateDetail(playState), getDownloadStateDetail(downloadState, row.errorMessage)].filter((detail) => detail != null);
   const suffix = details.length > 0 ? ` (${details.join(' / ')})` : '';

   if (playState === 'PLAYING' || playState === 'IN_GAME') return `${t('connected')}${suffix}`;

   const readyLabel = row.readyState === 'READY' ? t('ready') : row.readyState === 'AFK' ? t('afk') : t('notReady');
   return `${t('connected')} / ${readyLabel}${suffix}`;
}

function groupRows(rows: LiveRoomPlayerListRow[], mode: LiveMatchRoomControllerListRoomsItem['rosterMode'], noTeamLabel: string, sortMode: SortMode) {
   const compareRows = sortMode === 'song-rank' ? compareRowsBySongRank : compareRowsByName;

   if (mode === 'FLAT') return [{ key: 'flat', name: null, rows: withGlobalDisplayRanks(rows.toSorted(compareRows)) }];

   const grouped = new Map<string, { key: string; name: string; rows: LiveRoomPlayerListRow[] }>();
   for (const row of rows) {
      const key = row.teamName ?? 'none';
      const group = grouped.get(key) ?? { key, name: row.teamName ?? noTeamLabel, rows: [] };
      group.rows.push(row);
      grouped.set(key, group);
   }

   return [...grouped.values()]
      .toSorted((left, right) => (left.key === 'none' ? 1 : right.key === 'none' ? -1 : left.name.localeCompare(right.name)))
      .map((group) => {
         const sortedRows = group.rows.toSorted(compareRows);
         return { ...group, rows: sortMode === 'song-rank' ? withRelativeDisplayRanks(sortedRows) : withGlobalDisplayRanks(sortedRows) };
      });
}

function withGlobalDisplayRanks(rows: LiveRoomPlayerListRow[]) {
   return rows.map((row) => ({ row, displayRank: row.score?.rank ?? null }));
}

function withRelativeDisplayRanks(rows: LiveRoomPlayerListRow[]) {
   let nextRank = 1;
   return rows.map((row) => ({ row, displayRank: row.score ? nextRank++ : null }));
}

function compareRowsByName(left: LiveRoomPlayerListRow, right: LiveRoomPlayerListRow) {
   return (left.player?.name ?? 'Player').localeCompare(right.player?.name ?? 'Player');
}

function compareRowsBySongRank(left: LiveRoomPlayerListRow, right: LiveRoomPlayerListRow) {
   return (
      compareMissingLast(left.score?.accuracy, right.score?.accuracy, (a, b) => b - a) ||
      compareMissingLast(left.score?.rank, right.score?.rank, (a, b) => a - b) ||
      compareMissingLast(left.score?.score, right.score?.score, (a, b) => b - a) ||
      compareRowsByName(left, right)
   );
}

function compareMissingLast(left: number | null | undefined, right: number | null | undefined, compare: (left: number, right: number) => number) {
   if (left != null && right != null) return compare(left, right);
   if (left != null) return -1;
   if (right != null) return 1;
   return 0;
}

function getPlayStateDetail(value: LiveRoomPlayState) {
   switch (value) {
      case 'PLAYING':
      case 'IN_GAME':
         return 'Playing';
      case 'IDLE':
      case 'IN_MENU':
         return null;
      case 'PAUSED':
         return 'Paused';
      default:
         return formatEnumLabel(value);
   }
}

function getDownloadStateDetail(value: RoomMember['downloadState'], errorMessage: string | undefined) {
   if (value === 'ERROR' && errorMessage) return `${formatEnumLabel(value)}: ${errorMessage}`;
   if (value === 'DOWNLOADING' || value === 'ERROR') return formatEnumLabel(value);
   return null;
}
