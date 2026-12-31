'use client';

import { useState, type ChangeEvent } from 'react';

import { getRouteApi } from '@tanstack/react-router';
import { Check, Clock, Info, Loader2, MessageSquare, RotateCcw, Star, Target, X } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { ScoreOutcomeBadge } from '@/modules/scores/score-outcome-badge';
import { useScorePP, type ScorePPContext } from '@/modules/scores/score-pp-context';
import type {
   LeaderboardControllerGetLeaderboardScoresByIdDataItem,
   PlayerControllerGetPlayerScoresDataItem
} from '@/shared/api/generated/ApiParams';
import { Stat } from '@/shared/components/stat';
import { Time } from '@/shared/components/time';
import { cn, formatAccuracy, formatNumber, formatPP } from '@/shared/format/helpers';

const scoreRoute = getRouteApi('/score/$scoreId');

type ScoreStatsScore = PlayerControllerGetPlayerScoresDataItem['score'] | LeaderboardControllerGetLeaderboardScoresByIdDataItem;

interface ScoreStatsProps {
   score: ScoreStatsScore;
   weightedPP?: string;
   weightedPercent?: string;
   showAccuracy?: boolean;
   showPP?: boolean;
   legacyAccuracy?: boolean;
   accuracyPPContext?: ScorePPContext;
   className?: string;
   timeSet?: string | Date;
   size?: 'default' | 'compact';
   scoreStatMode?: 'scoreAndMods' | 'modsOnly';
   useContainerQueries?: boolean;
   showComments?: boolean;
}

export function ScoreStats({
   score,
   weightedPP,
   weightedPercent,
   showAccuracy = true,
   showPP = true,
   legacyAccuracy = false,
   accuracyPPContext,
   className,
   timeSet,
   size = 'default',
   scoreStatMode = 'scoreAndMods',
   useContainerQueries = false,
   showComments = false
}: ScoreStatsProps) {
   const t = useTranslations();
   const cq = useContainerQueries;
   const accuracy = formatAccuracy(score.accuracy * 100);
   const missedTotal = score.missedNotes + score.badCuts;
   const isCompact = size === 'compact';
   const statClassName = isCompact ? 'gap-1 rounded px-1.5 py-0.5 text-3xs' : undefined;
   const iconClassName = isCompact ? 'size-2.5' : undefined;
   const hasMods = score.mods.length > 0;
   const showScoreStat = scoreStatMode === 'scoreAndMods' || hasMods;

   const accuracyTrigger = (
      <Stat
         icon={Target}
         className={cn(
            statClassName,
            'cursor-default',
            legacyAccuracy ? 'border-muted-foreground/30 bg-muted/40' : 'border-status-warning/40 bg-status-warning/10'
         )}
         valueClassName={legacyAccuracy ? 'text-muted-foreground' : 'text-score-accuracy-good'}
         iconClassName={iconClassName}
      />
   );
   const scoreTrigger = <Stat className={cn(statClassName, 'cursor-default')} />;

   return (
      <div
         className={cn(
            'text-foreground flex cursor-default flex-wrap items-center justify-center gap-1',
            isCompact ? 'text-3xs' : 'flex-col text-sm',
            !isCompact && (cq ? '@min-[600px]/scorecard:items-end' : 'lg:items-end'),
            className
         )}
      >
         {score.playOutcome !== 'CLEAR' && score.playOutcomeTime != null ? (
            <ScoreOutcomeBadge outcome={score.playOutcome} time={score.playOutcomeTime} statClassName={statClassName} iconClassName={iconClassName} />
         ) : showAccuracy ? (
            <div className={cn('flex', isCompact ? 'gap-1' : 'gap-2', !isCompact && (cq ? '@min-[600px]/scorecard:mb-1' : 'lg:mb-1'))}>
               <Tooltip>
                  <TooltipTrigger render={accuracyTrigger}>
                     <span className="inline-flex items-center gap-1">
                        {accuracy}
                        {legacyAccuracy && <Info className={cn('opacity-70', isCompact ? 'size-2.5' : 'size-3')} />}
                     </span>
                  </TooltipTrigger>
                  <TooltipContent>
                     <p>{legacyAccuracy ? t('score.legacyAccuracy') : t('common.accuracy')}</p>
                  </TooltipContent>
               </Tooltip>
               {showPP && score.pp > 0 && (
                  <Stat
                     icon={Star}
                     className={cn(statClassName, 'border-score-pp bg-score-pp/10')}
                     iconClassName={cn(iconClassName, 'text-score-pp')}
                  >
                     {accuracyPPContext ? (
                        <Popover>
                           <PopoverTrigger render={<button type="button" className="hover:text-score-pp cursor-pointer rounded-sm text-left" />}>
                              {formatPP(score.pp)}pp
                           </PopoverTrigger>
                           <PopoverContent size="sm" className="w-64 cursor-default" align="end">
                              <AccuracyPreview score={score} ppContext={accuracyPPContext} isCompact={isCompact} />
                           </PopoverContent>
                        </Popover>
                     ) : (
                        <Tooltip>
                           <TooltipTrigger render={<span className="cursor-default" />}>{formatPP(score.pp)}pp</TooltipTrigger>
                           <TooltipContent>
                              <p>{t('common.performancePoints')}</p>
                           </TooltipContent>
                        </Tooltip>
                     )}
                     {weightedPP && weightedPercent && (
                        <Tooltip>
                           <TooltipTrigger
                              render={<span className={cn('cursor-default opacity-70', isCompact ? 'text-4xs ml-1' : 'text-3xs ml-1.5')} />}
                           >
                              [{weightedPP}pp]
                           </TooltipTrigger>
                           <TooltipContent>
                              <p>{t('score.weighted', { weightedPercent })}</p>
                           </TooltipContent>
                        </Tooltip>
                     )}
                  </Stat>
               )}
            </div>
         ) : null}

         <div className={cn('flex items-center', isCompact ? 'gap-1' : 'gap-2')}>
            {showComments && score.commentCount ? (
               <scoreRoute.Link
                  params={{ scoreId: score.id }}
                  hash="comments"
                  aria-label={t('comments.title', { count: score.commentCount, formatted: score.commentCount })}
               >
                  <Stat icon={MessageSquare} className={cn(statClassName, 'hover:border-primary/50 transition-colors')} iconClassName={iconClassName}>
                     {score.commentCount}
                  </Stat>
               </scoreRoute.Link>
            ) : null}
            {showScoreStat && (
               <Tooltip>
                  <TooltipTrigger render={scoreTrigger}>
                     {scoreStatMode === 'modsOnly' ? (
                        <span className="font-semibold">{score.mods.join(', ')}</span>
                     ) : (
                        <span className="inline-flex items-baseline gap-1.5">
                           {formatNumber(score.modifiedScore)}
                           {hasMods && <span className="text-muted-foreground text-3xs font-semibold">{score.mods.join(', ')}</span>}
                        </span>
                     )}
                  </TooltipTrigger>
                  <TooltipContent>
                     <p>{scoreStatMode === 'modsOnly' ? t('score.mods') : t('score.score')}</p>
                  </TooltipContent>
               </Tooltip>
            )}
            <Stat
               icon={score.fullCombo ? Check : X}
               className={cn(
                  statClassName,
                  score.fullCombo
                     ? 'border-score-combo-full bg-score-combo-full/10 text-score-combo-full'
                     : 'border-score-combo-broken bg-score-combo-broken/10 text-score-combo-broken'
               )}
               valueClassName={score.fullCombo ? 'text-score-combo-full' : 'text-score-combo-broken'}
               iconClassName={cn(iconClassName, score.fullCombo ? 'text-score-combo-full' : 'text-score-combo-broken')}
            >
               {score.fullCombo ? 'FC' : missedTotal === 0 ? 'FC' : missedTotal}
            </Stat>
         </div>

         {timeSet && (
            <Stat icon={Clock} className={cn(statClassName, 'cursor-default')} iconClassName={iconClassName}>
               <Time short date={timeSet} />
            </Stat>
         )}
      </div>
   );
}

function isNumberArray(value: number | readonly number[]): value is readonly number[] {
   return Array.isArray(value);
}

function AccuracyPreview({ score, ppContext, isCompact }: { score: ScoreStatsScore; ppContext: ScorePPContext; isCompact: boolean }) {
   const t = useTranslations();
   const maxAccuracyPercent = ppContext.leaderboard.realm.positiveModifiers ? 114 : 100;
   const actualAccuracyPercent = Math.min(maxAccuracyPercent, Math.max(0, score.accuracy * 100));
   const [accuracyPercent, setAccuracyPercent] = useState(actualAccuracyPercent);
   const [accuracyDraft, setAccuracyDraft] = useState<string | null>(null);
   const { pp, isLoading } = useScorePP(ppContext, accuracyPercent / 100);
   const previewPP = Math.abs(accuracyPercent - actualAccuracyPercent) < 0.000001 ? score.pp : pp;

   function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
      const { value } = event.currentTarget;
      setAccuracyDraft(value);
      const next = Number.parseFloat(value.replace(',', '.'));
      if (Number.isFinite(next)) setAccuracyPercent(Math.min(maxAccuracyPercent, Math.max(0, next)));
   }

   return (
      <div className="flex flex-col gap-3">
         <div className="flex items-center justify-between gap-3">
            <div className="text-foreground text-xs font-semibold">{t('score.accuracyPreview')}</div>
            <Button
               type="button"
               variant="ghost-icon"
               size="icon-xs"
               onClick={() => {
                  setAccuracyPercent(actualAccuracyPercent);
                  setAccuracyDraft(null);
               }}
               aria-label={t('score.resetAccuracyPreview')}
            >
               <RotateCcw className="size-3" />
            </Button>
         </div>

         <div className="flex items-center gap-2">
            <Slider
               value={accuracyPercent}
               onValueChange={(value) => setAccuracyPercent(isNumberArray(value) ? value[0] : value)}
               min={0}
               max={maxAccuracyPercent}
               step={0.01}
               aria-label={t('score.accuracyPreview')}
               className="min-w-0 flex-1"
            />
            <div className="border-input dark:bg-input/30 focus-within:border-ring focus-within:ring-ring/50 flex h-7 w-24 shrink-0 items-center gap-1 rounded-md border bg-transparent px-2 text-xs shadow-xs transition-colors focus-within:ring-3">
               <Input
                  type="text"
                  variant="bare"
                  inputMode="decimal"
                  value={accuracyDraft ?? accuracyPercent.toFixed(2)}
                  onChange={handleInputChange}
                  onFocus={(event) => event.currentTarget.select()}
                  onBlur={() => setAccuracyDraft(null)}
                  onKeyDown={(event) => {
                     if (event.key === 'Enter') event.currentTarget.blur();
                  }}
                  aria-label={t('score.accuracyPreview')}
                  className="min-w-0 flex-1 text-right"
               />
               <span className="text-muted-foreground text-3xs pointer-events-none select-none">%</span>
            </div>
         </div>

         <div className="bg-secondary/35 flex items-center justify-between rounded border px-2 py-1.5">
            <span className="text-muted-foreground text-2xs">{t('common.pp')}</span>
            <span className={cn('text-foreground inline-flex min-h-4 items-center text-xs font-semibold tabular-nums', isCompact && 'text-2xs')}>
               {isLoading && previewPP == null ? (
                  <Loader2 className="size-3 animate-spin opacity-60" />
               ) : previewPP == null ? (
                  '--'
               ) : (
                  `${formatPP(previewPP)}pp`
               )}
            </span>
         </div>
      </div>
   );
}
