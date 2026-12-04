import type { CSSProperties } from 'react';

import { useTranslations } from 'use-intl';

import { Bars, Keys, Split } from '@/modules/sliced/sliced-art';
import { CardBottom, CardTop, Foot, Glitch, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import { minuteSeconds, useSlicedFormat } from '@/modules/sliced/sliced-format';
import { MapRow } from '@/modules/sliced/sliced-links';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Axis, Label, Title } from '@/modules/sliced/sliced-text';

export function MostPlayedCard({ story, played }: { story: SlicedPlayer; played: NonNullable<SlicedPlayer['mostPlayed']> }) {
   const t = useTranslations('sliced');
   const f = useSlicedFormat();
   const shown = [
      { key: 'clears', value: played.clears, swatch: 'bg-sliced-clear', label: t('mostPlayed.clears', { count: f.int(played.clears) }) },
      { key: 'fails', value: played.fails, swatch: 'bg-sliced-fail', label: t('mostPlayed.fails', { count: f.int(played.fails) }) },
      { key: 'restarts', value: played.restarts, swatch: 'bg-sliced-neutral', label: t('mostPlayed.restarts', { count: f.int(played.restarts) }) },
      { key: 'quits', value: played.quits, swatch: 'bg-sliced-quit', label: t('mostPlayed.quits', { count: f.int(played.quits) }) }
   ].filter((part) => part.value > 0);
   const peak = played.endings.indexOf(Math.max(...played.endings));
   const peakAt = (peak + 0.5) / played.endings.length;
   const peakStyle: CSSProperties & { '--at': string } = { '--at': `${peakAt * 100}%` };

   return (
      <SlicedCard tone="normal" slab={72} seed={12}>
         <CardTop>
            <Label>{t('mostPlayed.label')}</Label>
            <MapRow map={played.map} tone="normal" className="mt-3" />
            <div className="mt-3 flex min-w-0 items-baseline gap-3">
               <Glitch text={f.int(played.runs)} size={27} width={60} inRow />
               <Title className="min-w-0">{t('mostPlayed.runs')}</Title>
            </div>
         </CardTop>
         <CardBottom>
            <Split parts={shown} />
            <Keys keys={shown} />
            <Spacer />
            <Label>{t('mostPlayed.whereEnded')}</Label>
            <Bars values={played.endings} />
            <Axis>
               <span>0:00</span>
               {peakAt > 0.15 && peakAt < 0.85 && (
                  <span className="absolute left-(--at) -translate-x-1/2" style={peakStyle}>
                     {minuteSeconds((peak + 0.5) * (played.durationSeconds / played.endings.length))}
                  </span>
               )}
               <span>{minuteSeconds(played.durationSeconds)}</span>
            </Axis>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}
