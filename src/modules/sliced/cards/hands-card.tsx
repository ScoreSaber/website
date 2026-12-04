import type { CSSProperties } from 'react';

import { cx } from 'class-variance-authority';
import { useFormatter, useTranslations } from 'use-intl';

import { CardBottom, CardTop, Foot, Glitch, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Label, Line, Lines } from '@/modules/sliced/sliced-text';

export function HandsCard({ story, hands }: { story: SlicedPlayer; hands: NonNullable<SlicedPlayer['hands']> }) {
   const t = useTranslations('sliced');
   const format = useFormatter();
   const scores = hands.grid.filter((value) => value !== null);
   const low = Math.min(...scores);
   const high = Math.max(...scores);
   const span = high - low || 1;
   const weakest = hands.grid.indexOf(low);
   const best = hands.grid.indexOf(high);
   const position = (index: number) =>
      t('hands.position', {
         row: [t('hands.rows.top'), t('hands.rows.middle'), t('hands.rows.bottom')][Math.floor(index / 4)],
         column: [t('hands.columns.left'), t('hands.columns.centreLeft'), t('hands.columns.centreRight'), t('hands.columns.right')][index % 4]
      });
   const sides = [
      { key: 'left', label: t('hands.left'), value: hands.left, weaker: hands.left < hands.right },
      { key: 'right', label: t('hands.right'), value: hands.right, weaker: hands.right < hands.left }
   ];

   return (
      <SlicedCard tone="pp" slab={62} seed={4}>
         <CardTop>
            <Label>{t('hands.label')}</Label>
            <div className="mt-5 flex min-w-0 items-end gap-5">
               {sides.map((side) => (
                  <div key={side.key} className={cx('min-w-0', side.weaker && 'opacity-60')}>
                     <Label>{side.label}</Label>
                     <Glitch text={format.number(side.value * 100, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} size={15.5} width={40} />
                  </div>
               ))}
            </div>
         </CardTop>
         <CardBottom>
            <Spacer />
            <Label>{t('hands.byPosition')}</Label>
            <div className="gap-1.2 my-2.5 grid grid-cols-4">
               {hands.grid.map((value, n) => {
                  const style: CSSProperties & { '--cell-level': number } = { '--cell-level': value === null ? 0 : 30 + (70 * (value - low)) / span };
                  return (
                     <span
                        key={n}
                        className={cx(
                           'grid aspect-[1.45] place-items-center font-pixel text-sliced-label',
                           n === weakest ? 'bg-white text-sliced-bg' : 'bg-tone-cell text-tone-ink'
                        )}
                        style={style}
                     >
                        {value === null ? '--' : format.number(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                     </span>
                  );
               })}
            </div>
            <Lines>
               <Line label={t('hands.weakest')}>{position(weakest)}</Line>
               <Line label={t('hands.best')}>{position(best)}</Line>
            </Lines>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}
