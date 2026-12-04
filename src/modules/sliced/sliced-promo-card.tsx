import { Link } from '@tanstack/react-router';
import { cx } from 'class-variance-authority';
import { X } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Cubes } from '@/modules/sliced/sliced-art';
import { canvasClass, Glitch, Slab, type SlabStyle } from '@/modules/sliced/sliced-card';

const SLAB_HEIGHT = 29;
const slabStyle: SlabStyle = { '--slab': `${SLAB_HEIGHT}cqw` };

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sliced-fg';
const promoButton = cx(
   'relative z-5 flex-none cursor-pointer border-(length:--sliced-frame) border-sliced-fg px-4 py-2 text-center font-pixel font-medium text-sliced-line text-sliced-fg uppercase shadow-sliced-button shadow-tone',
   focusRing
);

export function SlicedPromoCard({ year, slug, onDismiss }: { year: number; slug: string | null; onDismiss: () => void }) {
   const t = useTranslations('sliced');

   return (
      <aside className="drop-shadow-sliced-promo motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 fixed right-3 bottom-[calc(var(--content-offset-bottom)+0.75rem)] z-1600 w-[min(20rem,calc(100vw-1.5rem))] duration-300 sm:right-4 sm:bottom-4">
         <div className={cx(canvasClass, 'tone-scoresaber')} style={slabStyle}>
            <Slab />
            <Cubes seed={year} slab={SLAB_HEIGHT} />
            <div className="text-sliced-name leading-sliced-body relative z-2 flex flex-col p-6 font-medium">
               <h2 data-on-tone className="text-tone-ink flex h-[calc(var(--slab)-8cqw)] min-w-0 flex-none items-start gap-4 pr-9">
                  <Glitch text={t('title')} size={13} width={50} />
                  <span className="font-pixel text-sliced-promo-year leading-none font-medium">{year}</span>
               </h2>
               <div className="flex min-h-0 flex-1 flex-col gap-4 pt-11">
                  {slug ? (
                     <>
                        <p className="text-center">{t('promo.signedIn')}</p>
                        <Link
                           to="/sliced/$playerId/{-$year}"
                           params={{ playerId: slug, year }}
                           className={cx(promoButton, 'self-center')}
                           onClick={onDismiss}
                        >
                           {t('promo.view')}
                        </Link>
                     </>
                  ) : (
                     <p className="flex items-center justify-center gap-3">
                        {t.rich('promo.signedOut', {
                           link: (chunks) => (
                              <Link to="/login" search={{ redirectTo: '/sliced' }} className={promoButton} onClick={onDismiss}>
                                 {chunks}
                              </Link>
                           ),
                           rest: (chunks) => <span className="max-w-36 text-balance">{chunks}</span>
                        })}
                     </p>
                  )}
               </div>
            </div>
            <button
               type="button"
               className={cx(
                  'absolute top-2.5 right-2.5 z-3 grid size-8 cursor-pointer place-items-center text-tone-ink hover:bg-black/12',
                  focusRing
               )}
               aria-label={t('promo.dismiss')}
               onClick={onDismiss}
            >
               <X aria-hidden className="size-5" />
            </button>
         </div>
      </aside>
   );
}
