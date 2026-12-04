import { useFormatter, useTranslations } from 'use-intl';

import { CardBottom, CardTop, Foot, Glitch, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import { useViewerTimeZone } from '@/modules/sliced/sliced-format';
import { MapRow } from '@/modules/sliced/sliced-links';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Label } from '@/modules/sliced/sliced-text';

export function OpeningCard({ story }: { story: SlicedPlayer }) {
   const t = useTranslations('sliced');
   const format = useFormatter();
   const timeZone = useViewerTimeZone();

   return (
      <SlicedCard tone="scoresaber" slab={98} seed={3}>
         <CardTop>
            <Label>{t('scoreSaber')}</Label>
            <Spacer />
            <Glitch text={t('title')} size={21} />
            <Glitch text={String(story.year)} size={21} className="mb-13" />
         </CardTop>
         <CardBottom>
            <Spacer />
            <Label>{t('opening.firstPlay')}</Label>
            <MapRow map={story.firstPlay.map} muted className="mt-2.5">
               {format.dateTime(new Date(story.firstPlay.at), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone })}
            </MapRow>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}
