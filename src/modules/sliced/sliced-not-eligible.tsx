import type { NotFoundRouteProps } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';
import { z } from 'zod';

import { SlicedPoster } from '@/modules/sliced/sliced-poster';
import { NotFoundCard } from '@/shared/components/error/not-found-card';

export const slicedNotEligibleSchema = z.object({
   name: z.string(),
   year: z.number().int(),
   minimumPlays: z.number().int()
});

export function SlicedNotEligible({ data }: NotFoundRouteProps) {
   const t = useTranslations('sliced.notEligible');
   const parsed = slicedNotEligibleSchema.safeParse(data);
   if (!parsed.success) return <NotFoundCard />;
   const { name, year, minimumPlays } = parsed.data;

   return (
      <div className="flex flex-1 flex-col items-center gap-6 px-4 py-8">
         <SlicedPoster className="w-full max-w-3xl" />
         <div className="flex max-w-xl flex-col items-center gap-2 text-center">
            <h1 className="text-xl font-semibold wrap-break-word">{t('title', { name, year: String(year) })}</h1>
            <p className="text-muted-foreground">{t('body', { plays: minimumPlays, year: String(year) })}</p>
         </div>
      </div>
   );
}
