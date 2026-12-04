import { cx } from 'class-variance-authority';
import { useFormatter, useTranslations } from 'use-intl';

import { CardBottom, CardTop, Foot, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import { useSlicedFormat } from '@/modules/sliced/sliced-format';
import { Cover, Diff, linkHoverText, MapLink } from '@/modules/sliced/sliced-links';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Label, Line, Lines, Small, Title } from '@/modules/sliced/sliced-text';
import { formatStars } from '@/shared/format/helpers';

type Pick = NonNullable<NonNullable<SlicedPlayer['twin']>['pick']>;

export function TwinPickCard({ story, pick }: { story: SlicedPlayer; pick: Pick }) {
   const t = useTranslations('sliced');
   const format = useFormatter();
   const f = useSlicedFormat();

   return (
      <SlicedCard tone="easy" slab={74} seed={15}>
         <CardTop>
            <Label>{t('twinPick.label')}</Label>
            <Small className="mt-1.5">{t('twinPick.subtitle')}</Small>
            <MapLink map={pick.map}>
               <Cover hash={pick.map.hash} size="pick" className="mt-3.5" />
               <Title size="song" className={cx('mt-3 truncate', linkHoverText)}>
                  {pick.map.songName}
               </Title>
            </MapLink>
            <Small className="mt-1">
               <Diff map={pick.map} tone="easy" /> {pick.map.stars !== null && formatStars(pick.map.stars)}
            </Small>
         </CardTop>
         <CardBottom>
            <Spacer />
            <Lines>
               <Line label={t('twinPick.theirScore')}>{f.accuracy(pick.theirAccuracy)}</Line>
               <Line label={t('twinPick.theirPP')}>{t('pp', { pp: f.int(pick.theirPP) })}</Line>
            </Lines>
            <Lines className="mt-5">
               <Line label={t('twinPick.estimate')}>
                  {format.number(pick.estimateAccuracy, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 })}
               </Line>
               <Line label={t('twinPick.estimatePP')}>{t('pp', { pp: f.int(pick.estimatePP) })}</Line>
            </Lines>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}
