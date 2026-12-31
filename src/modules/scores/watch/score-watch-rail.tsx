'use client';

import { getRouteApi } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

import { buildPlayerSummary } from '@/modules/player/player-summary';
import { LiveAvatar } from '@/modules/player/shared/live-avatar';
import { setAutoplayNext, useAutoplayNext } from '@/modules/scores/watch/autoplay-preference';
import { PlayList } from '@/modules/watch/play-list';
import type { ScoreControllerGetRelatedScoresResponse, ScoreControllerGetScoreResponse } from '@/shared/api/generated/ApiParams';
import { CountryImage } from '@/shared/components/country-image';
import { cn, formatAccuracy, formatNumber, formatPP, rankToPage } from '@/shared/format/helpers';
import { isLeaderboardRanked } from '@/shared/format/styling';

const scoreRoute = getRouteApi('/score/$scoreId');
const mapDifficultyRoute = getRouteApi('/map/$id/difficulty/$leaderboardId');

export function ScoreWatchRail({ detail, related }: { detail: ScoreControllerGetScoreResponse; related: ScoreControllerGetRelatedScoresResponse }) {
   const t = useTranslations('score');
   const { score, leaderboard } = detail;
   const { around, similar } = related;
   const ranked = isLeaderboardRanked(leaderboard);
   const autoplayNext = useAutoplayNext();

   return (
      <aside className="flex min-w-0 flex-col gap-5">
         {around.length > 0 && (
            <section className="flex flex-col gap-2">
               <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">{t('watch.around')}</h2>
                  <mapDifficultyRoute.Link
                     params={{ id: leaderboard.map.id, leaderboardId: leaderboard.id }}
                     search={{ page: rankToPage(score.rank, 12), highlight: score.id }}
                     className="text-muted-foreground hover:text-foreground flex items-center text-xs transition-colors"
                  >
                     {t('watch.fullLeaderboard')}
                     <ChevronRight className="size-3.5" />
                  </mapDifficultyRoute.Link>
               </div>
               <ol className="flex flex-col">
                  {around.map((entry) => {
                     const current = entry.player.id === score.player.id;
                     return (
                        <li key={entry.id}>
                           <scoreRoute.Link
                              params={{ scoreId: entry.id }}
                              aria-current={entry.id === score.id ? 'page' : undefined}
                              className={cn(
                                 'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors',
                                 current ? 'bg-primary/10' : 'hover:bg-accent/50'
                              )}
                           >
                              <span className="text-muted-foreground min-w-7 shrink-0 text-xs tabular-nums">#{formatNumber(entry.rank)}</span>
                              <LiveAvatar player={entry.player} size={24} linked={false} />
                              <CountryImage country={entry.player.country} className="shrink-0" />
                              <span className={cn('min-w-0 flex-1 truncate font-medium', buildPlayerSummary(entry.player).roleClassName)}>
                                 {entry.player.name}
                              </span>
                              <span className="text-score-accuracy-good shrink-0 text-xs font-semibold tabular-nums">
                                 {leaderboard.maxScore > 0 ? formatAccuracy(entry.accuracy * 100) : formatNumber(entry.modifiedScore)}
                              </span>
                              {ranked && (
                                 <span className="text-score-pp w-16 shrink-0 text-right text-xs font-semibold tabular-nums">
                                    {formatPP(entry.pp)}pp
                                 </span>
                              )}
                           </scoreRoute.Link>
                        </li>
                     );
                  })}
               </ol>
            </section>
         )}

         {around.length > 0 && similar.length > 0 && <Separator />}

         {similar.length > 0 && (
            <section className="flex flex-col gap-2">
               <div className="flex items-center justify-between gap-3">
                  <h2 className="truncate text-sm font-semibold">{t('watch.otherPlays', { player: score.player.name })}</h2>
                  <Label className="shrink-0">
                     {t('watch.autoplay')}
                     <Checkbox checked={autoplayNext} onCheckedChange={setAutoplayNext} />
                  </Label>
               </div>
               <PlayList plays={similar} />
            </section>
         )}
      </aside>
   );
}
