import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { getSlicedLinkCard } from '@/modules/sliced/actions/sliced';
import { SlicedLinkCard } from '@/modules/sliced/sliced-link-card';
import { PageError } from '@/shared/components/error/page-error';
import { buildSeoHead } from '@/shared/seo/metadata';
import { requestOrNotFound } from '@/shared/url-state/params';

const cardParamsSchema = z.object({
   playerId: z.string().regex(/^\d+$/),
   year: z.coerce.number().int()
});

export const Route = createFileRoute('/sliced/$playerId/$year/card')({
   params: {
      parse: (params) => requestOrNotFound(cardParamsSchema.safeParse(params)),
      stringify: ({ playerId, year }) => ({ playerId, year: String(year) })
   },
   loader: ({ params }) => getSlicedLinkCard({ data: params }),
   head: () => buildSeoHead({ title: 'Sliced', noindex: true }),
   component: SlicedCardRoute
});

function SlicedCardRoute() {
   const data = Route.useLoaderData();
   if (!data.ok) return <PageError status={data.status} />;

   return (
      <div className="bg-background fixed top-0 left-0 z-[2147483647] h-[630px] w-[1200px]">
         <SlicedLinkCard story={data.data} slug={data.data.player.vanity ?? data.data.player.id} />
      </div>
   );
}
