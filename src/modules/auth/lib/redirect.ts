import { Result } from 'better-result';

import { env } from '@/env';

export function getApiOrigin() {
   return new URL(env.NEXT_PUBLIC_API_URL).origin;
}

export function getSiteUrl(path: string) {
   return new URL(path, env.NEXT_PUBLIC_SITE_URL).href;
}

export function safeSiteRedirect(value: string | null | undefined, fallback: string) {
   if (!value) return fallback;

   return Result.unwrapOr(
      Result.try(() => {
         const url = new URL(value, env.NEXT_PUBLIC_SITE_URL);
         return url.origin === new URL(env.NEXT_PUBLIC_SITE_URL).origin ? url.href : fallback;
      }),
      fallback
   );
}

export function safeSitePath(value: string | null | undefined, fallback: string) {
   const url = new URL(safeSiteRedirect(value, getSiteUrl(fallback)), env.NEXT_PUBLIC_SITE_URL);
   return `${url.pathname}${url.search}${url.hash}`;
}
