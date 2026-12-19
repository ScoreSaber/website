import { Api } from './generated/Api';
import { realmRequest } from './realm';

import { env } from '@/env';

export const api = new Api({
   baseUrl: env.NEXT_PUBLIC_API_URL.replace(/\/$/, ''),
   baseApiParams: { credentials: 'include' },
   customFetch: (input, init) => fetch(realmRequest(input, init?.method, env.NEXT_PUBLIC_API_URL), init)
});
