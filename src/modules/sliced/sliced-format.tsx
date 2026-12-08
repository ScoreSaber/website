import { useSyncExternalStore } from 'react';

import { useFormatter, useTranslations } from 'use-intl';

import { env } from '@/env';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';

export const SLICED_HOST = `${new URL(env.NEXT_PUBLIC_SITE_URL).host}/sliced`;

export const DAY_MS = 86_400_000;

export const coverUrl = (hash: string) => `https://cdn.scoresaber.com/covers/${hash}.png?cors`;

export const minuteSeconds = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export const daysPlayed = (story: SlicedPlayer) => story.days.plays.filter((count) => count > 0).length;

export const topPlayBeaten = (topPlay: NonNullable<SlicedPlayer['topPlay']>) => (topPlay.peers ? topPlay.peersBeaten / topPlay.peers : 0);

const noSubscription = () => () => {};

export function useViewerTimeZone() {
   return useSyncExternalStore(
      noSubscription,
      () => Intl.DateTimeFormat().resolvedOptions().timeZone,
      () => 'UTC'
   );
}

export function useSlicedFormat() {
   const format = useFormatter();
   const t = useTranslations('sliced');

   const decimalUnderTen = (value: number) => {
      const digits = Math.abs(Math.round(value * 10) / 10) < 10 ? 1 : 0;
      return format.number(value, { minimumFractionDigits: digits, maximumFractionDigits: digits });
   };
   const topShare = (top: number) => decimalUnderTen(Math.max(top, 0.1));

   return {
      int: (value: number) => format.number(Math.round(value)),
      topShare,
      signedPP: (value: number) => {
         const rounded = Math.round(value);
         return t('pp', { pp: `${rounded > 0 ? '+' : rounded < 0 ? '−' : ''}${format.number(Math.abs(rounded))}` });
      },
      percent: (value: number) => format.number(value, { style: 'percent', maximumFractionDigits: 0 }),
      beaten: (fraction: number) => {
         const nearAll = fraction >= 0.995 && fraction < 1;
         const digits = nearAll ? 1 : 0;
         return format.number(nearAll ? Math.floor(fraction * 1000) / 1000 : fraction, {
            style: 'percent',
            minimumFractionDigits: digits,
            maximumFractionDigits: digits
         });
      },
      accuracy: (value: number) => format.number(value, { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      pp: (value: number) =>
         value < 0.005 ? '0' : value < 1 ? format.number(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : decimalUnderTen(value),
      angle: (deviation: number, limit: number) => {
         const flooredDeviation = Math.floor(deviation * 100 + 1e-9) / 100;
         return t('closeCalls.angle', {
            value: format.number(flooredDeviation, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            limit: format.number(limit, { maximumFractionDigits: 1 })
         });
      },
      top: (top: number | null) =>
         top === null ? null : t.rich('top', { top: topShare(top), n: (chunks) => <span className="min-w-[5ch] text-right">{chunks}</span> }),
      duration: (seconds: number) => {
         const minutes = Math.floor(seconds / 60);
         if (minutes === 0) return t('seconds', { seconds: Math.floor(seconds) });
         return minutes >= 60
            ? t('hoursMinutes', { hours: Math.floor(minutes / 60), minutes: minutes % 60 })
            : t('minutesSeconds', { minutes, seconds: String(Math.floor(seconds % 60)).padStart(2, '0') });
      }
   };
}
