import { Api } from './generated/Api';

import { env } from '@/env';

export const api = new Api({
   baseUrl: env.NEXT_PUBLIC_API_URL.replace(/\/$/, ''),
   baseApiParams: { secure: true, credentials: 'include' },
   securityWorker: () => ({}),
   customFetch: (input, init) => fetch(input, { ...init, credentials: 'include' })
});
