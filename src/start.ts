import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start';
import { getCookie, setResponseHeader } from '@tanstack/react-start/server';

import { REALM_COOKIE } from '@/shared/api/realm';

const realmCache = createMiddleware().server(({ next }) => {
   if (getCookie(REALM_COOKIE) === 'PPv3') setResponseHeader('Cache-Control', 'private, no-store');
   return next();
});

const csrfMiddleware = createCsrfMiddleware({
   filter: (ctx) => ctx.handlerType === 'serverFn'
});

export const startInstance = createStart(() => ({
   requestMiddleware: [csrfMiddleware, realmCache]
}));
