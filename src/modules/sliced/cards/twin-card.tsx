import { useEffect, useState, type CSSProperties, type SVGProps } from 'react';

import { cx } from 'class-variance-authority';
import { useTranslations } from 'use-intl';

import { Keys, Sky } from '@/modules/sliced/sliced-art';
import { CardBottom, CardTop, Foot, Glitch, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import { useSlicedFormat } from '@/modules/sliced/sliced-format';
import { PlayerLine } from '@/modules/sliced/sliced-links';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Label, Small, Title } from '@/modules/sliced/sliced-text';

const BOUNCING_COLUMNS = 4;
let twinHintDismissed = false;

export function TwinCard({ story, twin }: { story: SlicedPlayer; twin: NonNullable<SlicedPlayer['twin']> }) {
   const t = useTranslations('sliced');
   const f = useSlicedFormat();
   const [active, setActive] = useState<number | null>(null);
   const [bouncing, setBouncing] = useState<string[]>([]);
   const traitCount = twin.traits.length;
   useEffect(() => {
      if (twinHintDismissed) return;
      const shuffled = Array.from({ length: traitCount }, (_, index) => index).toSorted(() => Math.random() - 0.5);
      setBouncing(shuffled.slice(0, BOUNCING_COLUMNS).map((index) => `${index}:${Math.round(Math.random())}`));
   }, [traitCount]);
   const show = (index: number | null) => {
      twinHintDismissed = true;
      setBouncing([]);
      setActive(index);
   };
   const score = (value: number) => Math.round(value * 100);
   const scores = (index: number) => [
      { key: 'you', label: `${t('you')} ${score(twin.you[index])}`, swatch: 'bg-sliced-yellow' },
      { key: 'them', label: `${t('them')} ${score(twin.them[index])}`, swatch: 'bg-sliced-violet' }
   ];
   const columnProps = (index: number, row: number): SVGProps<SVGGElement> => {
      const order = bouncing.indexOf(`${index}:${row}`);
      const hint: CSSProperties & { '--hint-order': number } = { '--hint-order': order };
      return {
         className: cx('cursor-pointer outline-none', order >= 0 && 'not-in-data-capturing:motion-safe:animate-sliced-hint'),
         style: order < 0 ? undefined : hint,
         role: 'button',
         tabIndex: row === 1 ? 0 : -1,
         'aria-label': [t(`twin.traits.${twin.traits[index]}`), ...scores(index).map((entry) => entry.label)].join(', '),
         onPointerEnter: (event) => event.pointerType === 'mouse' && show(index),
         onPointerLeave: (event) => event.pointerType === 'mouse' && setActive(null),
         onClick: () => show(active === index ? null : index),
         onFocus: () => show(index),
         onBlur: () => setActive(null)
      };
   };
   const meta = [
      twin.player.rank === null ? null : `#${f.int(twin.player.rank)}`,
      twin.player.headset,
      t('twin.since', { year: String(twin.player.since) })
   ];

   return (
      <SlicedCard tone="pp" slab={54} seed={13}>
         <CardTop>
            <Label>{t('twin.label')}</Label>
            <div className="mt-2 flex min-w-0 items-baseline gap-3">
               <Glitch text={f.percent(twin.match)} size={30} width={62} inRow />
               <Title className="min-w-0">{t('twin.match')}</Title>
            </div>
         </CardTop>
         <CardBottom>
            <Sky
               rows={[
                  { values: twin.them, className: 'text-sliced-violet' },
                  { values: twin.you, className: 'text-sliced-yellow' }
               ]}
               active={active}
               columnProps={columnProps}
            />
            <div className="mt-2 text-center">
               <Keys
                  centred
                  keys={
                     active === null
                        ? [
                             { key: 'you', label: t('you'), swatch: 'bg-sliced-yellow' },
                             { key: 'them', label: t('them'), swatch: 'bg-sliced-violet' }
                          ]
                        : scores(active)
                  }
               />
               <Label className="mt-1.2 min-h-[1.2em]" aria-live="polite">
                  {active !== null && t(`twin.traits.${twin.traits[active]}`)}
               </Label>
            </div>
            <Spacer />
            <PlayerLine player={twin.player}>
               <Small muted>{meta.filter((part) => part !== null).join(' · ')}</Small>
            </PlayerLine>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}
