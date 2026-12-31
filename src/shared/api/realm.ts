import { createIsomorphicFn } from '@tanstack/react-start';
import { getCookie } from '@tanstack/react-start/server';

export const REALM_COOKIE = 'ss_realm';

export const ppv3Selected = createIsomorphicFn()
   .server(() => getCookie(REALM_COOKIE) !== 'Main')
   .client(() => !document.cookie.split('; ').includes(`${REALM_COOKIE}=Main`));

export function realmRequest(input: RequestInfo | URL, method: string | undefined, baseUrl: string) {
   if (method !== 'GET' || input instanceof Request || !ppv3Selected()) return input;
   const url = new URL(input, baseUrl);
   if (url.origin !== new URL(baseUrl).origin || !/^\/api\/v2\/(players|maps|leaderboards|scores|feed|user\/@me)(\/|$)/.test(url.pathname))
      return input;
   if (url.searchParams.has('realmId')) return input;
   url.searchParams.set('realmId', 'PPv3');
   return url;
}
