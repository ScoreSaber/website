import { Link } from '@tanstack/react-router';
import { cx } from 'class-variance-authority';
import { useTranslations } from 'use-intl';

import { canvasClass, CardContent, CardTop, Glitch, Slab, type SlabStyle } from '@/modules/sliced/sliced-card';

const tileStyle: SlabStyle = { '--slab': '52cqw' };

export function SlicedYearPicker({ slug, years }: { slug: string; years: number[] }) {
   const t = useTranslations('sliced');

   return (
      <div className="flex flex-1 flex-col items-center gap-6 px-4 py-8">
         <h1 className="font-pixel text-3xl uppercase">{t('title')}</h1>
         <ul className="flex w-full max-w-3xl flex-wrap justify-center gap-3">
            {years.map((year) => (
               <li key={year} className="w-[calc(50%-0.375rem)] sm:w-60">
                  <Link
                     to="/sliced/$playerId/{-$year}"
                     params={{ playerId: slug, year }}
                     className={cx(
                        canvasClass,
                        'block aspect-4/3 tone-scoresaber focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sliced-fg'
                     )}
                     style={tileStyle}
                  >
                     <Slab />
                     <CardContent>
                        <CardTop>
                           <Glitch text={String(year)} size={30} />
                        </CardTop>
                     </CardContent>
                  </Link>
               </li>
            ))}
         </ul>
      </div>
   );
}
