import { useFormatter, useTranslations } from 'use-intl';

import { Heat } from '@/modules/sliced/sliced-art';
import { CardBottom, CardTop, Foot, Glitch, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import { DAY_MS, daysPlayed, useSlicedFormat, useViewerTimeZone } from '@/modules/sliced/sliced-format';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Axis, Label, Line, Lines } from '@/modules/sliced/sliced-text';

const AXIS_LABELS = 5;

export function DaysCard({ story }: { story: SlicedPlayer }) {
   const t = useTranslations('sliced');
   const format = useFormatter();
   const f = useSlicedFormat();
   const timeZone = useViewerTimeZone();
   const { days } = story;
   const peakUtc = days.playsByHourUtc.indexOf(Math.max(...days.playsByHourUtc));
   const first = new Date(story.from);
   const last = new Date(new Date(story.to).getTime() - DAY_MS);
   const months = (last.getUTCFullYear() - first.getUTCFullYear()) * 12 + last.getUTCMonth() - first.getUTCMonth() + 1;
   const axis = [
      ...new Set(Array.from({ length: Math.min(AXIS_LABELS, months) }, (_, n) => Math.round((n * (months - 1)) / Math.max(1, AXIS_LABELS - 1))))
   ].map((offset) => new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + offset, 1)));

   return (
      <SlicedCard tone="expertPlus" slab={58} seed={7}>
         <CardTop>
            <Label>{t('days.label')}</Label>
            <Glitch text={f.int(daysPlayed(story))} size={34} className="mt-2" />
         </CardTop>
         <CardBottom>
            <Heat from={story.from} plays={days.plays} />
            <Axis>
               {axis.map((month) => (
                  <span key={month.getTime()}>{format.dateTime(month, { month: 'short', timeZone: 'UTC' })}</span>
               ))}
            </Axis>
            <Spacer />
            <Lines>
               <Line label={t('days.longestSession')}>{f.duration(days.longestSessionSeconds)}</Line>
               <Line label={t('days.peakHour')}>{format.dateTime(new Date(Date.UTC(story.year, 6, 1, peakUtc)), { hour: 'numeric', timeZone })}</Line>
               <Line label={t('days.longestStreak')}>{t('days.streak', { count: days.longestStreakDays })}</Line>
            </Lines>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}
