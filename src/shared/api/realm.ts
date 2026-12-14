export const REALM_COOKIE = 'ss_realm';

export function ppv3Selected() {
   return !import.meta.env.SSR && document.cookie.split('; ').includes(`${REALM_COOKIE}=PPv3`);
}

export function realmRequest(input: RequestInfo | URL, method: string | undefined, baseUrl: string) {
   if (method !== 'GET' || input instanceof Request) return;
   const url = new URL(input, baseUrl);
   if (url.origin !== new URL(baseUrl).origin || !/^\/api\/v2\/(players|maps|leaderboards|scores|user\/@me)(\/|$)/.test(url.pathname)) return;
   if (url.searchParams.has('realmId')) return;
   url.searchParams.set('realmId', 'PPv3');
   return url;
}
