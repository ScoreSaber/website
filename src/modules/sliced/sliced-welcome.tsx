import { Link } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { SlicedPoster } from '@/modules/sliced/sliced-poster';

export function SlicedWelcome() {
   const t = useTranslations('sliced');

   return (
      <div className="flex flex-1 flex-col items-center gap-6 px-4 py-8">
         <h1 className="sr-only">{t('title')}</h1>
         <SlicedPoster className="w-full max-w-3xl" />
         <p className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center">
            {t.rich('promo.signedOut', {
               link: (chunks) => (
                  <Button asChild>
                     <Link to="/login" search={{ redirectTo: '/sliced' }}>
                        {chunks}
                     </Link>
                  </Button>
               ),
               rest: (chunks) => <span>{chunks}</span>
            })}
         </p>
      </div>
   );
}
