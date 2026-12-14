import { useLoaderData, type RegisteredRouter } from '@tanstack/react-router';

export function useAuth() {
   const user = useLoaderData({ from: '__root__', select: (data) => data.user });
   return { user };
}

export async function refreshSession(router: RegisteredRouter, redirectTo?: string) {
   router.clearCache();
   void router.options.context.queryClient.resetQueries({
      predicate: ({ queryKey }) => queryKey[0] !== 'root-messages' && queryKey[0] !== 'realms'
   });
   await router.invalidate({ sync: true });
   if (redirectTo) await router.navigate({ href: redirectTo, replace: true });
}
