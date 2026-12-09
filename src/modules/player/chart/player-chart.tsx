'use client';

import { Chart as ChartJS, Filler, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { useTranslations } from 'use-intl';

import { PlayerChartControls } from './player-chart-controls';
import { PlayerChartStats } from './player-chart-stats';

import { METRICS, type MetricKey, type PlayerChartStats as PlayerChartStatsValue } from '@/modules/player/chart/chart-types';
import { usePlayerChart } from '@/modules/player/chart/use-player-chart';
import { DenyahSkeletonOverlay } from '@/modules/player/denyah/denyah-skeleton-overlay';
import type { PlayerControllerGetPlayerHistoryItem } from '@/shared/api/generated/ApiParams';
import { getChartTooltipColors, getLineChartBaseOptions } from '@/shared/components/chart/chart-options';
import { ChartShell } from '@/shared/components/chart/chart-shell';
import { cn } from '@/shared/format/helpers';

ChartJS.register(LineController, LinearScale, PointElement, LineElement, Tooltip, Filler, Legend);
ChartJS.defaults.plugins.tooltip.enabled = true;

export type PlayerChartProps = {
   stats: PlayerChartStatsValue;
   history: PlayerControllerGetPlayerHistoryItem[];
   enabledMetrics: MetricKey[];
};

export function PlayerChart({ stats, history, enabledMetrics }: PlayerChartProps) {
   const t = useTranslations();
   const chart = usePlayerChart(stats, history, enabledMetrics);
   const pulseMetric = chart.activeKeys[0];

   return (
      <div className="animate-in fade-in flex flex-col gap-3 duration-300">
         <PlayerChartControls chart={chart} />

         <PlayerChartStats metricStats={chart.metricStats} metricLabels={chart.metricLabels} />

         <div className="bg-card hidden justify-center rounded-lg border p-8 noscript:flex">
            <div className="text-muted-foreground text-center">
               <div className="mb-2 text-3xl">📈</div>
               <p>{t('player.chartNoJs')}</p>
               <p className="mt-1 text-sm opacity-70">{t('player.chartEnableJs')}</p>
            </div>
         </div>

         <ChartShell className="h-72 p-4 shadow-xs noscript:hidden">
            <DenyahSkeletonOverlay rankHistory={chart.sortedHistory} rankVisible={chart.activeMetrics.has('rank')} />
            <div ref={chart.pulseRef} className="pointer-events-none absolute z-10 hidden -translate-1/2">
               <span
                  className={cn(
                     'animate-pulse-ring absolute -top-3 -left-3 size-6 rounded-full border-2 border-(--metric)',
                     pulseMetric && METRICS[pulseMetric].toneClass
                  )}
               />
            </div>
            <Line
               data={{ datasets: chart.datasets }}
               plugins={[chart.nowPulsePlugin]}
               options={{
                  ...getLineChartBaseOptions(),
                  scales: chart.scales,
                  plugins: {
                     title: { display: false },
                     legend: { display: false },
                     tooltip: {
                        enabled: true,
                        ...getChartTooltipColors(chart.chartColors),
                        displayColors: true,
                        callbacks: chart.tooltipCallbacks
                     }
                  }
               }}
            />
         </ChartShell>
      </div>
   );
}
