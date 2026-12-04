import { useTranslations } from 'use-intl';

import { Split } from '@/modules/sliced/sliced-art';
import { CardBottom, CardTop, Foot, Glitch, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import { useSlicedFormat } from '@/modules/sliced/sliced-format';
import { MapRow, PlayerLine } from '@/modules/sliced/sliced-links';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Label, Line, Small, Title } from '@/modules/sliced/sliced-text';

export function RivalCard({ story, rival }: { story: SlicedPlayer; rival: NonNullable<SlicedPlayer['rival']> }) {
   const t = useTranslations('sliced');
   const f = useSlicedFormat();

   return (
      <SlicedCard tone="hard" slab={80} seed={10}>
         <CardTop>
            <Label>{t('rival.label')}</Label>
            <div className="mt-4">
               <PlayerLine player={rival.player}>{rival.player.rank !== null && <Small>#{f.int(rival.player.rank)}</Small>}</PlayerLine>
            </div>
            <div className="mt-3 flex min-w-0 items-baseline gap-3">
               <Glitch text={f.int(rival.snipedYou)} size={30} inRow />
            </div>
            <Title size="rival">{t('rival.snipedYou')}</Title>
         </CardTop>
         <CardBottom>
            <Split
               parts={[
                  { key: 'you', value: rival.snipedBack, swatch: 'bg-sliced-neutral', text: t('rival.you', { count: f.int(rival.snipedBack) }) },
                  { key: 'them', value: rival.snipedYou, swatch: 'bg-tone', text: t('rival.them', { count: f.int(rival.snipedYou) }) }
               ]}
            />
            <Line label={t('rival.snipedBack')}>{f.int(rival.snipedBack)}</Line>
            <Spacer />
            <Label>{t('rival.mostContested')}</Label>
            <MapRow map={rival.mostContested.map} muted className="my-2.5" />
            <Line label={t('rival.leadChanges')}>{f.int(rival.mostContested.leadChanges)}</Line>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}
