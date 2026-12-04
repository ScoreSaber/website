import { useFormatter, useTranslations } from 'use-intl';

import { Field } from '@/modules/sliced/sliced-art';
import { CardBottom, CardTop, Foot, Glitch, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import { topPlayBeaten, useSlicedFormat } from '@/modules/sliced/sliced-format';
import { MapRow } from '@/modules/sliced/sliced-links';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Label, Line, Lines, Small } from '@/modules/sliced/sliced-text';

export function TopPlayCard({ story, topPlay }: { story: SlicedPlayer; topPlay: NonNullable<SlicedPlayer['topPlay']> }) {
   const t = useTranslations('sliced');
   const format = useFormatter();
   const f = useSlicedFormat();
   const beaten = topPlayBeaten(topPlay);

   return (
      <SlicedCard tone="scoresaber" slab={66} seed={16}>
         <CardTop>
            <Label>{t('topPlay.label')}</Label>
            <MapRow map={topPlay.map} tone="scoresaber" className="mt-3">
               {t('pp', { pp: format.number(topPlay.pp, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })}
            </MapRow>
            <div className="mt-2 flex min-w-0 items-baseline gap-3">
               <Glitch text={f.beaten(beaten)} size={27} inRow />
            </div>
            <Small className="max-w-50">{t('topPlay.beaten')}</Small>
         </CardTop>
         <CardBottom>
            <Field place={Math.min(100, Math.max(1, 100 - Math.round(beaten * 100)))} />
            <Spacer />
            <Lines>
               <Line label={t('topPlay.score')}>{f.accuracy(topPlay.accuracy)}</Line>
               <Line label={t('topPlay.globalRank')}>#{f.int(topPlay.rank)}</Line>
            </Lines>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}
