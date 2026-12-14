import { createFileRoute } from '@tanstack/react-router';

import { RealmTeaser } from '@/modules/ppv3/realm-teaser';
import { buildSeoHead } from '@/shared/seo/metadata';

export const Route = createFileRoute('/ppv3')({
   head: () => buildSeoHead({ title: 'PPv3', path: '/ppv3', noindex: true }),
   component: RealmTeaser
});
