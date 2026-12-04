import { createFileRoute, redirect } from '@tanstack/react-router';

import { getSlicedHome } from '@/modules/sliced/actions/sliced';
import { SlicedNotEligible } from '@/modules/sliced/sliced-not-eligible';
import { SlicedWelcome } from '@/modules/sliced/sliced-welcome';
import { SlicedYearPicker } from '@/modules/sliced/sliced-year-picker';
import { PageError } from '@/shared/components/error/page-error';
import { buildSeoHead } from '@/shared/seo/metadata';

export const Route = createFileRoute('/sliced/')({
   loader: async () => {
      const home = await getSlicedHome();
      if (home?.ok && home.data.years.length === 1) throw redirect({ to: '/sliced/$playerId/{-$year}', params: { playerId: home.data.slug } });
      return home;
   },
   head: ({ loaderData }) =>
      loaderData
         ? buildSeoHead({ title: 'Sliced', noindex: true })
         : buildSeoHead({
              title: 'Sliced',
              description: 'Your year on ScoreSaber',
              path: '/sliced',
              image: '/images/sliced.png',
              imageAlt: 'Sliced',
              twitterCard: 'summary_large_image'
           }),
   component: SlicedHomeRoute,
   notFoundComponent: SlicedNotEligible
});

function SlicedHomeRoute() {
   const home = Route.useLoaderData();
   if (!home) return <SlicedWelcome />;
   if (!home.ok) return <PageError status={home.status} />;
   return <SlicedYearPicker slug={home.data.slug} years={home.data.years} />;
}
