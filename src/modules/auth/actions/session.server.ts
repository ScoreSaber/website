import '@tanstack/react-start/server-only';

import { getRequestHeaders, setCookie } from '@tanstack/react-start/server';
import { Result } from 'better-result';

import { env } from '@/env';
import { REALM_COOKIE } from '@/shared/api/realm';

const siteAuthCookieMaxAge = 30 * 24 * 60 * 60;

type AuthCookieOptions = {
   httpOnly: boolean;
   sameSite: 'lax';
   secure: boolean;
   path: string;
   maxAge: number;
   domain?: string;
};

export function setAuthCookie(token: string) {
   clearHostAuthCookie();
   setCookie('token', token, getAuthCookieOptions());
}

export function clearAuthCookie() {
   setCookie(REALM_COOKIE, '', { path: '/', maxAge: 0 });
   clearHostAuthCookie();

   const options = getAuthCookieOptions();
   if (options.domain) {
      setCookie('token', '', { ...options, maxAge: 0 });
   }
}

export function readAuthCookie() {
   const token = getLastCookieValue(getRequestHeaders().get('cookie'), 'token');
   return token && token !== 'null' ? token : null;
}

function getAuthCookieOptions(): AuthCookieOptions {
   const currentHost = getRequestHeaders().get('host')?.split(':')[0] ?? new URL(env.NEXT_PUBLIC_SITE_URL).hostname;
   const domain = getSiteAuthCookieDomain(currentHost);

   const options: AuthCookieOptions = {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      path: '/',
      maxAge: siteAuthCookieMaxAge
   };
   if (domain) options.domain = domain;
   return options;
}

function getSiteAuthCookieDomain(hostname: string) {
   if (env.NODE_ENV === 'production' && (hostname === 'scoresaber.com' || hostname.endsWith('.scoresaber.com'))) {
      return '.scoresaber.com';
   }

   if (env.NODE_ENV !== 'production') {
      if (hostname === 'scoresaber.local' || hostname.endsWith('.scoresaber.local')) return '.scoresaber.local';
      if (hostname === 'scoresaber.localhost' || hostname.endsWith('.scoresaber.localhost')) {
         return '.scoresaber.localhost';
      }
   }

   return undefined;
}

function clearHostAuthCookie() {
   const options = getAuthCookieOptions();
   setCookie('token', '', {
      httpOnly: options.httpOnly,
      sameSite: options.sameSite,
      secure: options.secure,
      path: options.path,
      maxAge: 0
   });
}

function getLastCookieValue(header: string | null, name: string) {
   if (!header) return null;

   let value: string | null = null;
   for (const part of header.split(';')) {
      const [cookieName, ...cookieValueParts] = part.trim().split('=');
      if (cookieName !== name) continue;

      const raw = cookieValueParts.join('=');
      value = Result.unwrapOr(
         Result.try(() => decodeURIComponent(raw)),
         raw
      );
   }

   return value;
}
