import '@tanstack/react-start/server-only';

import { getCookie, getRequest, setCookie } from '@tanstack/react-start/server';
import { Result } from 'better-result';

import { Api, type RequestParams } from './generated/Api';
import { realmRequest } from './realm';

import { env } from '@/env';
import { readAuthCookie } from '@/modules/auth/actions/session.server';

import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';

const VISITOR_COOKIE_NAME = 'ss_vid';
const VISITOR_HEADER_NAME = 'x-scoresaber-visitor-id';
const VISITOR_SIGNATURE_HEADER_NAME = 'x-scoresaber-visitor-signature';
const VISITOR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const VISITOR_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const requestVisitorIds = new WeakMap<Request, string>();

export const publicApi = new Api({
   baseUrl: env.API_URL,
   baseApiParams: { secure: true, credentials: 'omit' },
   securityWorker: () => buildRequestSecurityParams(false),
   customFetch: createServerFetch('omit')
});

export const api = new Api({
   baseUrl: env.API_URL,
   baseApiParams: { secure: true, credentials: 'include' },
   securityWorker: () => buildRequestSecurityParams(true),
   customFetch: createServerFetch('include')
});

function buildRequestSecurityParams(includeAuth: boolean): RequestParams {
   const headers: Record<string, string> = {};
   const visitorId = readOrCreateVisitorId();
   const secret = env.VISITOR_RATE_LIMIT_SECRET;

   if (secret) {
      headers[VISITOR_HEADER_NAME] = visitorId;
      headers[VISITOR_SIGNATURE_HEADER_NAME] = createHmac('sha256', secret).update(visitorId).digest('hex');

      const ip = getRequest().headers.get('cf-connecting-ip');
      if (ip && isIP(ip)) {
         headers['x-scoresaber-visitor-ip'] = ip;
         headers['x-scoresaber-visitor-ip-signature'] = createHmac('sha256', secret).update(`${visitorId}:${ip}`).digest('hex');
      }
   }

   if (includeAuth) {
      const token = Result.unwrapOr(Result.try(readAuthCookie), null);
      if (token) {
         headers.Cookie = `token=${token}`;
         return { headers, credentials: 'include' };
      }
   }

   return Object.keys(headers).length > 0 ? { headers } : {};
}

function readOrCreateVisitorId() {
   const existingVisitorId = Result.unwrapOr(
      Result.try(() => getCookie(VISITOR_COOKIE_NAME) ?? null),
      null
   );
   if (existingVisitorId && VISITOR_ID_PATTERN.test(existingVisitorId)) return existingVisitorId;

   const request = getRequest();
   const requestVisitorId = requestVisitorIds.get(request);
   if (requestVisitorId) return requestVisitorId;

   const visitorId = crypto.randomUUID();
   requestVisitorIds.set(request, visitorId);
   setCookie(VISITOR_COOKIE_NAME, visitorId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      path: '/',
      maxAge: VISITOR_COOKIE_MAX_AGE
   });

   return visitorId;
}

function createServerFetch(credentials: RequestCredentials) {
   return (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (env.CF_ACCESS_CLIENT_ID && env.CF_ACCESS_CLIENT_SECRET) {
         headers.set('CF-Access-Client-Id', env.CF_ACCESS_CLIENT_ID);
         headers.set('CF-Access-Client-Secret', env.CF_ACCESS_CLIENT_SECRET);
      }

      const nextInit: RequestInit = { ...init, headers, credentials };
      if (!init || !('cache' in init)) {
         const cookieHeader = headers.get('Cookie') ?? '';
         const isAuthenticated = cookieHeader.includes('token=') && !cookieHeader.includes('token=null');
         if (isAuthenticated || headers.has(VISITOR_HEADER_NAME)) {
            nextInit.cache = 'no-store';
         }
      }

      return fetch(realmRequest(input, init?.method, env.API_URL), nextInit);
   };
}
