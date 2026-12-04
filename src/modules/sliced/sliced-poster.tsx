import { cx } from 'class-variance-authority';
import { useTranslations } from 'use-intl';

import { Cubes } from '@/modules/sliced/sliced-art';
import { canvasClass, CardContent, CardTop, Glitch, Slab, Spacer, type SlabStyle } from '@/modules/sliced/sliced-card';
import { SLICED_HOST } from '@/modules/sliced/sliced-format';
import { Label } from '@/modules/sliced/sliced-text';

const SLAB_HEIGHT = 36;
const CUBES_SEED = 26;
const slabStyle: SlabStyle = { '--slab': `${SLAB_HEIGHT}cqw` };

export function SlicedPoster({ className }: { className?: string }) {
   const t = useTranslations('sliced');

   return (
      <div className={cx(canvasClass, 'tone-scoresaber aspect-[40/21]', className)} style={slabStyle}>
         <Slab />
         <Cubes seed={CUBES_SEED} slab={SLAB_HEIGHT} />
         <CardContent>
            <CardTop>
               <Label>{t('scoreSaber')}</Label>
               <Spacer />
               <Glitch text={t('title')} size={17} className="mb-4" />
            </CardTop>
            <Spacer />
            <div className="font-pixel text-sliced-link-meta text-sliced-muted tracking-sliced-foot gap-1.2 -mb-2 flex items-center justify-center font-medium uppercase">
               <img src="/scoresaber.svg" alt="" className="h-3 w-auto" />
               {SLICED_HOST}
            </div>
         </CardContent>
      </div>
   );
}
