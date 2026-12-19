import { useQuery } from '@tanstack/react-query';
import { useLoaderData, type RegisteredRouter } from '@tanstack/react-router';

import { getCurrentSession } from './actions/member';

export function useAuth() {
   const hasSession = useLoaderData({ from: '__root__', select: (data) => data.hasSession });
   const session = useQuery({
      queryKey: ['current-session'],
      queryFn: ({ signal }) => getCurrentSession({ signal }),
      enabled: hasSession,
      staleTime: 5 * 60 * 1000,
      retry: 1
   });

   return {
      user: hasSession ? (session.data ?? null) : null,
      isSignedOut: !hasSession || session.data === null
   };
}

export async function refreshSession(router: RegisteredRouter, redirectTo?: string) {
   router.clearCache();
   void router.options.context.queryClient.resetQueries({
      predicate: ({ queryKey }) => queryKey[0] !== 'root-messages' && queryKey[0] !== 'realms'
   });
   await router.invalidate({ sync: true });
   if (redirectTo) await router.navigate({ href: redirectTo, replace: true });
}
