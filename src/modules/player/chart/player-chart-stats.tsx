'use client';

import { useTranslations } from 'use-intl';

import { METRICS, type MetricKey, type MetricLabel } from '@/modules/player/chart/chart-types';
import type { buildPlayerChartMetricStats } from '@/modules/player/chart/player-chart-model';
import { cn } from '@/shared/format/helpers';

export function PlayerChartStats({
   metricStats,
   metricLabels
}: {
   metricStats: ReturnType<typeof buildPlayerChartMetricStats>;
   metricLabels: Record<MetricKey, MetricLabel>;
}) {
   const t = useTranslations();

   return (
      <div className="flex flex-wrap items-center justify-center gap-3">
         {metricStats.map(({ key, current, change, changeLabel, peak }) => {
            const metric = METRICS[key];
            const isRank = key === 'rank';
            const absChange = Math.abs(change);
            const formattedChange = isRank
               ? absChange > 0 && absChange < 0.1
                  ? absChange.toPrecision(2)
                  : absChange.toLocaleString(undefined, { maximumFractionDigits: 1 })
               : key === 'averageAccuracy'
                 ? (absChange > 0 && absChange < 0.01
                      ? absChange.toPrecision(2)
                      : absChange.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 })) + '%'
                 : metric.formatTick(absChange);
            return (
               <div
                  key={key}
                  className={cn('flex items-center gap-3 rounded-md border-l-2 border-(--metric) bg-(--metric)/10 px-3 py-1.5', metric.toneClass)}
               >
                  <div className="text-center">
                     <div className="text-base font-bold text-(--metric) tabular-nums">
                        {isRank ? `#${current.toLocaleString()}` : metric.formatTick(current)}
                     </div>
                     <div className="text-muted-foreground text-3xs tracking-wider uppercase">{metricLabels[key].shortLabel}</div>
                  </div>
                  <div className="text-center">
                     <div
                        className={cn(
                           'text-sm font-bold tabular-nums',
                           change > 0 ? 'text-status-success' : change < 0 ? 'text-status-error' : 'text-muted-foreground'
                        )}
                     >
                        {change > 0 ? `+${formattedChange}` : change < 0 ? `-${formattedChange}` : '+/-0'}
                     </div>
                     <div className="text-muted-foreground text-3xs tracking-wider uppercase">{changeLabel}</div>
                  </div>
                  {peak !== null && (
                     <div className="text-center">
                        <div className="text-status-success text-base font-bold tabular-nums">
                           {isRank ? `#${peak.toLocaleString()}` : metric.formatTick(peak)}
                        </div>
                        <div className="text-muted-foreground text-3xs tracking-wider uppercase">{t('player.peakRecorded')}</div>
                     </div>
                  )}
               </div>
            );
         })}
      </div>
   );
}
