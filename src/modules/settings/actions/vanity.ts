import { createServerFn } from '@tanstack/react-start';

import { api } from '@/shared/api/server-api';
import { actionApiData } from '@/shared/result/action';

const claimVanityFn = createServerFn({ method: 'POST' })
   .validator((slug: string) => slug)
   .handler(({ data }) => actionApiData(api.user.userControllerClaimVanity({ slug: data })));

export async function claimVanity(slug: string) {
   return claimVanityFn({ data: slug });
}
