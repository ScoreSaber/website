'use client';

import { useEffect, useState } from 'react';

import { FaEye, FaEyeSlash, FaInfoCircle } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { Button, buttonVariants } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { METRICS, TIME_RANGE_SCHEMA, TIME_RANGE_VALUES } from '@/modules/player/chart/chart-types';
import type { usePlayerChart } from '@/modules/player/chart/use-player-chart';
import { useDenyahMode } from '@/modules/player/denyah/denyah-mode-context';
import { Runaway } from '@/modules/player/denyah/runaway';
import { cn } from '@/shared/format/helpers';

export function PlayerChartControls({ chart }: { chart: ReturnType<typeof usePlayerChart> }) {
   const t = useTranslations();
   const denyahMode = useDenyahMode();
   const [isShiftHeld, setIsShiftHeld] = useState(false);
   const { activeMetrics, isShowingEstimated, timeRange, timeRangeLabels } = chart;

   useEffect(() => {
      const onKey = (e: KeyboardEvent) => setIsShiftHeld(e.shiftKey);
      window.addEventListener('keydown', onKey);
      window.addEventListener('keyup', onKey);
      return () => {
         window.removeEventListener('keydown', onKey);
         window.removeEventListener('keyup', onKey);
      };
   }, []);

   return (
      <div className="flex flex-wrap items-center justify-center gap-1.5">
         <Tooltip open={chart.isInfoOpen} onOpenChange={chart.setIsInfoOpen}>
            <TooltipTrigger
               render={
                  <Button
                     variant="ghost-icon"
                     size="icon-xs"
                     aria-label={t('player.chartUsageTips')}
                     className="cursor-help"
                     onClick={() => chart.setIsInfoOpen((prev) => !prev)}
                  />
               }
            >
               <FaInfoCircle data-icon className="size-3.5" aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent side="top">
               <p className="font-medium">
                  <span className="hidden sm:inline">{t.rich('player.chartMultiSelectDesktop', { kbd: (chunks) => <Kbd>{chunks}</Kbd> })}</span>
                  <span className="sm:hidden">{t('player.chartMultiSelectMobile')}</span>
               </p>
            </TooltipContent>
         </Tooltip>

         <Separator orientation="vertical" variant="gradient" size="toolbar" className="mx-0.5" />

         <div role="group" className="flex flex-wrap justify-center gap-1.5">
            {chart.enabledMetricKeys.map((key) => {
               const isActive = activeMetrics.has(key);

               return (
                  <Runaway key={key} enabled={denyahMode}>
                     <button
                        type="button"
                        aria-pressed={isActive}
                        onPointerDown={() => chart.handlePointerDown(key)}
                        onPointerUp={(e) => chart.handlePointerUp(key, e.shiftKey)}
                        onPointerLeave={chart.handlePointerCancel}
                        onContextMenu={(e) => e.preventDefault()}
                        className={cn(
                           'focus-visible:border-ring focus-visible:ring-ring/50 inline-flex h-8 items-center justify-center rounded-md border px-3 text-xs font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-3',
                           isActive
                              ? 'text-badge-foreground border-transparent bg-(--metric) shadow-xs'
                              : 'border-border/40 bg-card/80 text-muted-foreground hover:bg-card hover:text-foreground backdrop-blur-xs',
                           isShiftHeld && !isActive && 'ring-muted-foreground/30 ring-1',
                           METRICS[key].toneClass
                        )}
                     >
                        {chart.metricLabels[key].shortLabel}
                     </button>
                  </Runaway>
               );
            })}
         </div>

         <Separator orientation="vertical" variant="gradient" size="toolbar" className="mx-1" />

         <Select
            value={timeRange}
            items={timeRangeLabels}
            onValueChange={(value) => {
               const result = TIME_RANGE_SCHEMA.safeParse(value);
               if (result.success) chart.setTimeRange(result.data);
            }}
         >
            <Runaway enabled={denyahMode}>
               <SelectTrigger variant="filter" size="compact">
                  <SelectValue aria-label={timeRangeLabels[timeRange]} />
               </SelectTrigger>
            </Runaway>
            <SelectContent alignItemWithTrigger={false} className="w-36">
               <SelectGroup>
                  <SelectLabel>{t('player.chartTimeRange')}</SelectLabel>
                  {TIME_RANGE_VALUES.map((value) => (
                     <SelectItem key={value} value={value}>
                        {timeRangeLabels[value]}
                     </SelectItem>
                  ))}
               </SelectGroup>
            </SelectContent>
         </Select>

         {chart.hasEstimated && (
            <>
               <Separator orientation="vertical" variant="gradient" size="toolbar" className="mx-1" />
               <Runaway enabled={denyahMode}>
                  <Tooltip>
                     <TooltipTrigger
                        render={
                           <button
                              type="button"
                              aria-label={isShowingEstimated ? t('player.hideEstimatedData') : t('player.showEstimatedData')}
                              aria-pressed={isShowingEstimated}
                              onClick={() => chart.setIsShowingEstimated((prev) => !prev)}
                              className={cn(
                                 buttonVariants({ variant: 'bare', size: 'icon-xs' }),
                                 'size-auto border p-1.5',
                                 isShowingEstimated
                                    ? 'border-profile-accent bg-profile-accent text-profile-accent-active-foreground hover:text-profile-accent-active-foreground shadow-xs'
                                    : 'border-border/40 bg-card/80 text-muted-foreground/60 hover:bg-card hover:text-muted-foreground backdrop-blur-xs'
                              )}
                           />
                        }
                     >
                        {isShowingEstimated ? <FaEye data-icon aria-hidden="true" /> : <FaEyeSlash data-icon aria-hidden="true" />}
                     </TooltipTrigger>
                     <TooltipContent side="bottom">
                        <p className="font-medium">{isShowingEstimated ? t('player.hideEstimatedData') : t('player.showEstimatedData')}</p>
                     </TooltipContent>
                  </Tooltip>
               </Runaway>
            </>
         )}
      </div>
   );
}
