import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { getSlicedStory } from '@/modules/sliced/actions/sliced';
import { daysPlayed } from '@/modules/sliced/sliced-format';
import { SlicedNotEligible } from '@/modules/sliced/sliced-not-eligible';
import { SlicedStory } from '@/modules/sliced/sliced-story';
import { PageError } from '@/shared/components/error/page-error';
import { formatNumber } from '@/shared/format/helpers';
import { buildSeoHead } from '@/shared/seo/metadata';
import { isPlayerId, isVanitySlug, requestOrNotFound, searchParam } from '@/shared/url-state/params';

const slicedParamsSchema = z.object({
   playerId: z.string().refine((value) => isPlayerId.safeParse(value).success || isVanitySlug.safeParse(value.toLowerCase()).success),
   year: z.coerce.number().int().min(2000).max(9999).optional()
});

const slicedSearchSchema = z.object({
   card: searchParam(z.coerce.number().int().min(1).optional()).catch(undefined)
});

export const Route = createFileRoute('/sliced/$playerId/{-$year}')({
   params: {
      parse: (params) => requestOrNotFound(slicedParamsSchema.safeParse(params)),
      stringify: ({ playerId, year }) => ({ playerId, year: year === undefined ? undefined : String(year) })
   },
   validateSearch: (search) => slicedSearchSchema.parse(search),
   loader: ({ params }) => getSlicedStory({ data: { playerId: params.playerId, year: params.year ?? null } }),
   head: ({ loaderData }) => {
      if (!loaderData?.ok) return buildSeoHead({ title: 'Sliced', noindex: true });
      const { story, slug, cardImageUrl } = loaderData.data;
      const { start, end } = story.rank;
      const title = `${story.player.name}'s Sliced ${story.year}`;

      return buildSeoHead({
         title,
         description: [
            start !== null && end !== null ? `#${formatNumber(start)} → #${formatNumber(end)}` : null,
            `${formatNumber(daysPlayed(story))} days played`,
            `${formatNumber(story.notes.cut.value)} notes cut`
         ]
            .filter((part) => part !== null)
            .join(' · '),
         path: `/sliced/${slug}/${story.year}`,
         image: cardImageUrl,
         imageAlt: title,
         twitterCard: 'summary_large_image'
      });
   },
   component: SlicedRoute,
   notFoundComponent: SlicedNotEligible
});

function SlicedRoute() {
   const data = Route.useLoaderData();
   const { card = 1 } = Route.useSearch();
   const navigate = Route.useNavigate();

   if (!data.ok) return <PageError status={data.status} />;

   return (
      <SlicedStory
         {...data.data}
         card={card}
         onCardChange={(next) => void navigate({ search: { card: next > 1 ? next : undefined }, replace: true, resetScroll: false })}
      />
   );
}
