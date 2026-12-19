import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';

import { readAuthCookie } from '@/modules/auth/actions/session.server';
import { ppv3Selected } from '@/shared/api/realm';

const realmCache = createMiddleware().server(({ next }) => {
   if (readAuthCookie() || !ppv3Selected()) setResponseHeader('Cache-Control', 'private, no-store');
   return next();
});

const csrfMiddleware = createCsrfMiddleware({
   filter: (ctx) => ctx.handlerType === 'serverFn'
});

export const startInstance = createStart(() => ({
   requestMiddleware: [csrfMiddleware, realmCache]
}));
