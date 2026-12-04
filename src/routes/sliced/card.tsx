import { createFileRoute } from '@tanstack/react-router';

import { SlicedPoster } from '@/modules/sliced/sliced-poster';
import { buildSeoHead } from '@/shared/seo/metadata';

export const Route = createFileRoute('/sliced/card')({
   head: () => buildSeoHead({ title: 'Sliced', noindex: true }),
   component: SlicedPosterRoute
});

function SlicedPosterRoute() {
   return (
      <div className="bg-background fixed top-0 left-0 z-[2147483647] h-[630px] w-[1200px]">
         <SlicedPoster className="w-[1200px]" />
      </div>
   );
}
