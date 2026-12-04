import { useFormatter, useTranslations } from 'use-intl';

import { Stair } from '@/modules/sliced/sliced-art';
import { CardBottom, CardTop, Foot, Glitch, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import { DAY_MS, useSlicedFormat } from '@/modules/sliced/sliced-format';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Label, Line, Lines } from '@/modules/sliced/sliced-text';

export function RankCard({ story }: { story: SlicedPlayer }) {
   const t = useTranslations('sliced');
   const format = useFormatter();
   const f = useSlicedFormat();
   const { rank } = story;
   const moved = rank.start !== null && rank.end !== null ? rank.start - rank.end : null;
   const monthly = rank.monthly.filter((value) => value !== null).map((value) => -value);
   const rankText = (value: number | null) => (value === null ? '--' : `#${f.int(value)}`);
   const startAt = rank.startAt === null ? null : new Date(rank.startAt);
   const lateStart = startAt && startAt.getTime() - new Date(story.from).getTime() > 7 * DAY_MS ? startAt : null;

   return (
      <SlicedCard tone="normal" slab={64} seed={18}>
         <CardTop>
            <Label>{t('rank.label')}</Label>
            {rank.start !== null && (
               <div className="font-pixel text-sliced-rank mt-3 font-medium opacity-72">
                  {rankText(rank.start)} →
                  {lateStart && (
                     <span className="text-sliced-rank-since">
                        {' · '}
                        {t('rank.since', { date: format.dateTime(lateStart, { day: 'numeric', month: 'short', timeZone: 'UTC' }) })}
                     </span>
                  )}
               </div>
            )}
            <Glitch text={rankText(rank.end)} size={30} />
         </CardTop>
         <CardBottom>
            {monthly.length > 1 && <Stair values={monthly} />}
            <Spacer />
            <Lines>
               {moved !== null && <Line label={moved < 0 ? t('rank.dropped') : t('rank.passed')}>{f.int(Math.abs(moved))}</Line>}
               {(rank.countryStart !== null || rank.countryEnd !== null) && (
                  <Line label={t('rank.countryRank')}>
                     {rankText(rank.countryStart)} → {rankText(rank.countryEnd)}
                  </Line>
               )}
               <Line label={rank.netPP < 0 ? t('netPP') : t('ppGained')}>{f.signedPP(rank.netPP)}</Line>
               {rank.bestMonth !== null && (
                  <Line label={t('rank.bestMonth')}>
                     {format.dateTime(new Date(Date.UTC(story.year, rank.bestMonth - 1, 1)), { month: 'long', timeZone: 'UTC' })}
                  </Line>
               )}
            </Lines>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}
