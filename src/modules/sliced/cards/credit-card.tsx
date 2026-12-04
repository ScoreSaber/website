import { useTranslations } from 'use-intl';

import { Seg } from '@/modules/sliced/sliced-art';
import { CardBottom, CardTop, Foot, Glitch, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import { useSlicedFormat } from '@/modules/sliced/sliced-format';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Label, Line, LineDots, LineLabel, lineRow, Lines, LineValue, Tag } from '@/modules/sliced/sliced-text';

type CreditCardProps = { story: SlicedPlayer } & (
   | { kind: 'artists'; credits: NonNullable<SlicedPlayer['artists']> }
   | { kind: 'mappers'; credits: NonNullable<SlicedPlayer['mappers']> }
);

export function CreditCard({ story, kind, credits }: CreditCardProps) {
   const t = useTranslations('sliced');
   const f = useSlicedFormat();
   const [first, ...rest] = credits;
   const artists = kind === 'artists';

   return (
      <SlicedCard tone={artists ? 'expertPlus' : 'easy'} slab={70} seed={artists ? 5 : 8}>
         <CardTop>
            <Label>{artists ? t('topArtist') : t('topMapper')}</Label>
            <Glitch text={first.name} size={artists ? 16.5 : 14.8} className="mt-5" />
            {first.plays > 0 && (
               <Tag className="mt-5">
                  {'maps' in first
                     ? t('credit.playsOnMaps', { plays: f.int(first.plays), maps: f.int(first.maps) })
                     : t('credit.plays', { plays: f.int(first.plays) })}
               </Tag>
            )}
         </CardTop>
         <CardBottom>
            <Lines>
               {rest.map((credit, n) => (
                  <div className={lineRow()} key={credit.name}>
                     <LineLabel>{n + 2}</LineLabel>
                     <LineValue>{credit.name}</LineValue>
                     <LineDots />
                     <LineValue className="text-tone-light flex-none">{f.signedPP(credit.weightedPP)}</LineValue>
                  </div>
               ))}
            </Lines>
            <Spacer />
            <Label>{t('credit.ppFrom', { name: first.name })}</Label>
            <Seg value={first.share * 100} className="mt-2 mb-2.5" />
            <Lines>
               <Line label={t('netPP')}>{f.signedPP(first.weightedPP)}</Line>
               <Line label={t('credit.share')}>{f.percent(first.share)}</Line>
            </Lines>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}
