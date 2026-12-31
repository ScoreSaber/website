'use client';

import { getRouteApi } from '@tanstack/react-router';
import { Play } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { DifficultyPill } from '@/modules/songs/difficulty-pill';
import type { PlayerControllerGetPlayerScoresDataItem } from '@/shared/api/generated/ApiParams';
import { FadeInImage } from '@/shared/components/fade-in-image';
import { Time } from '@/shared/components/time';
import { buildSongInfoProps, formatAccuracy, formatPP } from '@/shared/format/helpers';
import { isLeaderboardRanked } from '@/shared/format/styling';

const scoreRoute = getRouteApi('/score/$scoreId');

export function PlayList({ plays }: { plays: PlayerControllerGetPlayerScoresDataItem[] }) {
   const t = useTranslations('score');

   return (
      <ul className="flex flex-col gap-1">
         {plays.map(({ score, leaderboard }) => {
            const song = buildSongInfoProps(leaderboard);
            return (
               <li key={score.id}>
                  <scoreRoute.Link
                     params={{ scoreId: score.id }}
                     className="group/play hover:bg-accent/50 flex gap-3 rounded-md p-1.5 transition-colors"
                  >
                     <span className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-md">
                        <FadeInImage src={song.coverImage} alt="" fill className="object-cover" sizes="112px" />
                        {score.hasReplay && (
                           <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover/play:opacity-100">
                              <Play className="size-5 fill-white text-white" />
                           </span>
                        )}
                        <DifficultyPill
                           size="compact"
                           className="absolute right-1 bottom-1"
                           difficultyValue={song.difficultyValue}
                           difficultyName={song.difficultyName}
                           starValue={song.starValue}
                        />
                     </span>
                     <span className="text-muted-foreground flex min-w-0 flex-1 flex-col text-xs">
                        <span className="text-foreground line-clamp-2 text-sm leading-tight font-medium">{song.songName}</span>
                        <span className="mt-0.5 truncate">{song.levelAuthorName}</span>
                        <span className="flex items-center gap-1.5 tabular-nums">
                           {isLeaderboardRanked(leaderboard) && <span className="text-score-pp font-semibold">{formatPP(score.pp)}pp</span>}
                           {leaderboard.maxScore > 0 && <span>{formatAccuracy(score.accuracy * 100)}</span>}
                        </span>
                        <span className="flex items-center gap-1 tabular-nums">
                           {score.replayViewCount !== undefined && `${t('replayViews', { count: score.replayViewCount })} · `}
                           <Time date={score.createdAt} short />
                        </span>
                     </span>
                  </scoreRoute.Link>
               </li>
            );
         })}
      </ul>
   );
}
