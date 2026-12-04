import { useFormatter, useTranslations } from 'use-intl';

import { Seg } from '@/modules/sliced/sliced-art';
import { CardBottom, CardTop, Foot, Glitch, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import { useSlicedFormat } from '@/modules/sliced/sliced-format';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Axis, Label, Line, Lines, Title } from '@/modules/sliced/sliced-text';

export function WristCard({ story, wrist }: { story: SlicedPlayer; wrist: NonNullable<SlicedPlayer['wrist']> }) {
   const t = useTranslations('sliced');
   const format = useFormatter();
   const f = useSlicedFormat();

   return (
      <SlicedCard tone="expert" slab={78} seed={9}>
         <CardTop>
            <Label>{t('wrist.label')}</Label>
            <Glitch text={f.percent(wrist.share)} size={36} className="mt-3" />
            <Title>{t('wrist.wrist')}</Title>
         </CardTop>
         <CardBottom>
            <Seg value={wrist.share * 100} average={wrist.rankAverageShare === null ? null : wrist.rankAverageShare * 100} />
            <Axis>
               <span>{t('wrist.arm')}</span>
               <span>{t('wrist.wrist')}</span>
            </Axis>
            <Spacer />
            <Lines>
               {wrist.rankAverageShare !== null && <Line label={t('wrist.rankAverage')}>{f.percent(wrist.rankAverageShare)}</Line>}
               <Line label={t('wrist.handPerSwing')}>
                  {format.number(wrist.handTravelMetres * 100, { style: 'unit', unit: 'centimeter', maximumFractionDigits: 0 })}
               </Line>
               <Line label={t('wrist.wristPerSwing')}>{t('degrees', { value: f.int(wrist.wristDegrees) })}</Line>
            </Lines>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}
