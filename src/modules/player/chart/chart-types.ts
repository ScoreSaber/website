import { z } from 'zod';

import type { PlayerControllerGetPlayerHistoryItem } from '@/shared/api/generated/ApiParams';

export const METRIC_KEY_SCHEMA = z.enum(['rank', 'totalPP', 'averageAccuracy', 'totalSubmittedPlays']);
export type MetricKey = z.infer<typeof METRIC_KEY_SCHEMA>;
export const METRIC_KEYS = METRIC_KEY_SCHEMA.options;

export interface PlayerChartStats {
   rank: number;
   totalPP: number;
   averageAccuracy: number;
   totalSubmittedPlays: number;
}

interface MetricConfig {
   toneClass: string;
   getValue: (entry: PlayerControllerGetPlayerHistoryItem) => number;
   formatTick: (value: number) => string;
   reverse: boolean;
}

type MetricConfigs = { [Key in MetricKey]: MetricConfig };

export const METRICS: MetricConfigs = {
   rank: {
      toneClass: '[--metric:var(--chart-metric-rank)]',
      getValue: (e) => e.rank,
      formatTick: (v) => '#' + v.toLocaleString(),
      reverse: true
   },
   totalPP: {
      toneClass: '[--metric:var(--chart-metric-pp)]',
      getValue: (e) => e.totalPP,
      formatTick: (v) => v.toLocaleString(undefined, { maximumFractionDigits: 0 }) + 'pp',
      reverse: false
   },
   averageAccuracy: {
      toneClass: '[--metric:var(--chart-metric-acc)]',
      getValue: (e) => e.averageAccuracy,
      formatTick: (v) => v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 }) + '%',
      reverse: false
   },
   totalSubmittedPlays: {
      toneClass: '[--metric:var(--chart-metric-plays)]',
      getValue: (e) => e.totalSubmittedPlays,
      formatTick: (v) => v.toLocaleString(undefined, { maximumFractionDigits: 1 }),
      reverse: false
   }
};

export const TIME_RANGE_SCHEMA = z.enum(['7', '30', '90', '180', 'all']);
export type TimeRange = z.infer<typeof TIME_RANGE_SCHEMA>;
export const TIME_RANGE_VALUES = TIME_RANGE_SCHEMA.options;

export interface MetricLabel {
   label: string;
   shortLabel: string;
}
