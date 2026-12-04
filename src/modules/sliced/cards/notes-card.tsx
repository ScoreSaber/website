import { useFormatter, useTranslations } from 'use-intl';

import { CardBottom, CardTop, Foot, Glitch, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import { useSlicedFormat } from '@/modules/sliced/sliced-format';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Label, Line, Lines, Tag } from '@/modules/sliced/sliced-text';

export function NotesCard({ story }: { story: SlicedPlayer }) {
   const t = useTranslations('sliced');
   const format = useFormatter();
   const f = useSlicedFormat();
   const { notes } = story;
   const hours = f.int(notes.timePlayedSeconds / 3600);

   return (
      <SlicedCard tone="normal" slab={72} seed={11}>
         <CardTop>
            <Label>{t('notes.label')}</Label>
            <Glitch text={f.int(notes.cut.value)} size={15} className="mt-5" />
            {notes.cut.top !== null && <Tag className="mt-5">{t('notes.top', { top: f.topShare(notes.cut.top) })}</Tag>}
         </CardTop>
         <CardBottom>
            <Spacer />
            <Lines>
               <Line label={t('notes.timePlayed')}>{notes.timePlayedIsFloor ? t('hoursFloor', { hours }) : t('hours', { hours })}</Line>
               {notes.saberDistanceMetres !== null && (
                  <Line label={t('notes.saberDistance')}>
                     {format.number(notes.saberDistanceMetres / 1000, { style: 'unit', unit: 'kilometer', maximumFractionDigits: 0 })}
                  </Line>
               )}
               {notes.fastestSwingMetresPerSecond !== null && (
                  <Line label={t('notes.fastestSwing')}>
                     {format.number(notes.fastestSwingMetresPerSecond * 3.6, { style: 'unit', unit: 'kilometer-per-hour', maximumFractionDigits: 0 })}
                  </Line>
               )}
            </Lines>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}
