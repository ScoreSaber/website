import { getCookie, getRequestHeaders } from '@tanstack/react-start/server';

import csCzMessages from '../../messages/cs-CZ.json';
import deDeMessages from '../../messages/de-DE.json';
import enMessages from '../../messages/en.json';
import esEsMessages from '../../messages/es-ES.json';
import fiFiMessages from '../../messages/fi-FI.json';
import frFrMessages from '../../messages/fr-FR.json';
import itItMessages from '../../messages/it-IT.json';
import jaJpMessages from '../../messages/ja-JP.json';
import koKrMessages from '../../messages/ko-KR.json';
import nlNlMessages from '../../messages/nl-NL.json';
import plPlMessages from '../../messages/pl-PL.json';
import ptBrMessages from '../../messages/pt-BR.json';
import ruRuMessages from '../../messages/ru-RU.json';
import svSeMessages from '../../messages/sv-SE.json';
import zhCnMessages from '../../messages/zh-CN.json';
import zhTwMessages from '../../messages/zh-TW.json';

import { defaultLocale, locales, parseLocale, type Locale } from '@/i18n/config';
import { flattenMessages, mergeMessages, type Messages } from '@/shared/i18n/messages';

type AcceptedLocale = {
   value: string;
   quality: number;
};

const MIN_AUTO_LOCALE_COMPLETION = 0.35;

const localeMessages = {
   en: enMessages,
   'de-DE': deDeMessages,
   'ja-JP': jaJpMessages,
   'zh-CN': zhCnMessages,
   'ru-RU': ruRuMessages,
   'fr-FR': frFrMessages,
   'pl-PL': plPlMessages,
   'nl-NL': nlNlMessages,
   'pt-BR': ptBrMessages,
   'zh-TW': zhTwMessages,
   'cs-CZ': csCzMessages,
   'ko-KR': koKrMessages,
   'it-IT': itItMessages,
   'es-ES': esEsMessages,
   'sv-SE': svSeMessages,
   'fi-FI': fiFiMessages
};

const enEntries = flattenMessages(enMessages);
const localeStats = new Map(
   locales.map((locale) => {
      if (locale === defaultLocale) return [locale, { completion: 1, visible: true }];
      const entries = flattenMessages(localeMessages[locale]);
      let translated = 0;
      for (const key of enEntries.keys()) {
         if (entries.get(key)?.trim()) translated += 1;
      }
      const visible = [...entries.values()].some((value) => value.trim().length > 0);
      return [locale, { completion: translated / enEntries.size, visible }];
   })
);
const mergedMessages = new Map<Locale, Messages>();
const visibleLocales = locales.filter((locale) => localeStats.get(locale)?.visible ?? false);

export async function getLocale(): Promise<Locale> {
   const cookieLocale = getCookie('locale');
   if (cookieLocale) return parseLocale(cookieLocale);

   return getAcceptedLocale(getRequestHeaders().get('accept-language')) ?? defaultLocale;
}

export async function getMessages(): Promise<Messages> {
   const locale = await getLocale();
   if (locale === defaultLocale) return enMessages;

   let messages = mergedMessages.get(locale);
   if (!messages) {
      messages = mergeMessages(enMessages, localeMessages[locale]);
      mergedMessages.set(locale, messages);
   }
   return messages;
}

export function getVisibleLocales(): Locale[] {
   return visibleLocales;
}

function getAcceptedLocale(header: string | null): Locale | null {
   for (const { value } of parseAcceptedLocales(header)) {
      const locale = matchLocale(value);
      if (locale && (localeStats.get(locale)?.completion ?? 0) >= MIN_AUTO_LOCALE_COMPLETION) return locale;
   }

   return null;
}

function parseAcceptedLocales(header: string | null): AcceptedLocale[] {
   if (!header) return [];

   return header
      .split(',')
      .map((part) => {
         const [value, ...params] = part.trim().split(';');
         const quality = params
            .map((param) => param.trim())
            .find((param) => param.startsWith('q='))
            ?.slice(2);

         return {
            value,
            quality: quality ? Number(quality) : 1
         };
      })
      .filter((locale) => locale.value && Number.isFinite(locale.quality) && locale.quality > 0)
      .sort((a, b) => b.quality - a.quality);
}

function matchLocale(value: string): Locale | null {
   const requested = value.toLowerCase();
   const exact = locales.find((locale) => locale.toLowerCase() === requested);
   if (exact) return exact;

   if (requested.startsWith('zh-hans')) return 'zh-CN';
   if (requested.startsWith('zh-hant')) return 'zh-TW';

   const language = requested.split('-')[0];
   return locales.find((locale) => locale.toLowerCase() === language || locale.toLowerCase().startsWith(`${language}-`)) ?? null;
}
