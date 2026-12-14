import { Api } from './generated/Api';
import { ppv3Selected, realmRequest } from './realm';

import { env } from '@/env';

export const api = new Api({
   baseUrl: env.NEXT_PUBLIC_API_URL.replace(/\/$/, ''),
   baseApiParams: { secure: true, credentials: 'include' },
   securityWorker: () => ({}),
   customFetch: (input, init) => {
      const url = ppv3Selected() ? realmRequest(input, init?.method, env.NEXT_PUBLIC_API_URL) : undefined;
      return fetch(url ?? input, { ...init, credentials: 'include' });
   }
});
