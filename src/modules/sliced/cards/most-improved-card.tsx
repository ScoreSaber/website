import { useTranslations } from 'use-intl';

import { Stair } from '@/modules/sliced/sliced-art';
import { CardBottom, CardTop, Foot, Glitch, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import { useSlicedFormat } from '@/modules/sliced/sliced-format';
import { MapRow } from '@/modules/sliced/sliced-links';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Label, Line, Lines, Title } from '@/modules/sliced/sliced-text';

export function MostImprovedCard({ story, improved }: { story: SlicedPlayer; improved: NonNullable<SlicedPlayer['mostImproved']> }) {
   const t = useTranslations('sliced');
   const f = useSlicedFormat();

   return (
      <SlicedCard tone="easy" slab={72} seed={14}>
         <CardTop>
            <Label>{t('mostImproved.label')}</Label>
            <MapRow map={improved.map} tone="easy" className="mt-3" />
            <div className="mt-3 flex min-w-0 items-baseline gap-3">
               <Glitch text={f.int(improved.accuracies.length)} size={27} width={60} inRow />
               <Title className="min-w-0">{t('mostImproved.pbs')}</Title>
            </div>
         </CardTop>
         <CardBottom>
            <Stair values={improved.accuracies} />
            <Spacer />
            <Lines>
               <Line label={t('mostImproved.first')}>{f.accuracy(improved.accuracies[0])}</Line>
               <Line label={t('mostImproved.latest')}>{f.accuracy(improved.accuracies[improved.accuracies.length - 1])}</Line>
               <Line label={t('ppGained')}>{f.signedPP(improved.ppGained)}</Line>
            </Lines>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}
