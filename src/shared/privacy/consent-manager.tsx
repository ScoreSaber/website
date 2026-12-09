'use client';

import { type ReactNode, useMemo } from 'react';

import { ConsentBanner, ConsentDialog, ConsentProvider, ConsentTheme, type Theme } from '@c15t/react';
import { local } from '@c15t/react/modes';
import { getRouteApi } from '@tanstack/react-router';
import { useLocale, useTranslations } from 'use-intl';

import { consentStorageKey } from '@/shared/privacy/consent-storage';

const privacyRoute = getRouteApi('/legal/privacy');
const cookiesPolicyRoute = getRouteApi('/legal/cookies-policy');
const consentMode = local({
   acknowledgeNoRecords: true,
   policyRules: [{ id: 'scoresaber-necessary-cookies', match: { isDefault: true }, model: 'opt-in', prompt: 'choice' }]
});

const consentColors = {
   primary: 'var(--primary)',
   primaryHover: 'color-mix(in srgb, var(--primary) 88%, var(--foreground))',
   surface: 'var(--card)',
   surfaceHover: 'var(--secondary)',
   border: 'var(--border)',
   borderHover: 'color-mix(in srgb, var(--border) 70%, var(--foreground))',
   text: 'var(--foreground)',
   textMuted: 'var(--muted-foreground)',
   textOnPrimary: 'var(--primary-foreground)',
   overlay: 'color-mix(in srgb, var(--overlay) 62%, transparent)',
   switchTrack: 'var(--muted)',
   switchTrackActive: 'var(--primary)',
   switchThumb: 'var(--card)'
};

const consentTheme: Theme = {
   colors: consentColors,
   dark: consentColors,
   typography: {
      fontFamily: 'var(--font-sans)',
      fontSize: {
         sm: '0.8125rem',
         base: '0.875rem',
         lg: '1rem'
      },
      fontWeight: {
         normal: 400,
         medium: 500,
         semibold: 600
      },
      lineHeight: {
         tight: '1.25',
         normal: '1.5',
         relaxed: '1.625'
      }
   },
   radius: {
      sm: '0.375rem',
      md: '0.5rem',
      lg: '0.5rem',
      full: '9999px'
   },
   shadows: {
      sm: '0 1px 2px color-mix(in srgb, var(--overlay) 12%, transparent)',
      md: '0 12px 32px color-mix(in srgb, var(--overlay) 16%, transparent)',
      lg: '0 24px 70px color-mix(in srgb, var(--overlay) 24%, transparent)'
   },
   consentActions: {
      customize: {
         variant: 'primary',
         mode: 'stroke'
      }
   }
};

const titleClassName = 'text-base font-semibold tracking-normal text-foreground';
const descriptionClassName =
   'text-sm leading-6 text-muted-foreground [&>span]:mt-1.5 [&>span]:flex [&>span]:flex-wrap [&>span]:gap-x-1.5 [&_a]:text-primary! [&_a]:font-medium';

const consentComponents = {
   button: {
      primary: { className: 'h-10 min-w-0 cursor-pointer whitespace-nowrap rounded-md px-4 text-sm font-medium text-primary! shadow-none' },
      secondary: { className: 'h-9 min-w-28 cursor-pointer whitespace-nowrap rounded-md px-4 text-sm font-medium shadow-none' }
   }
};

function ConsentDescription({ description, privacyPolicy, cookiePolicy }: { description: string; privacyPolicy: string; cookiePolicy: string }) {
   return (
      <>
         {description}
         <span>
            <privacyRoute.Link>{privacyPolicy}</privacyRoute.Link>
            <span aria-hidden="true">·</span>
            <cookiesPolicyRoute.Link>{cookiePolicy}</cookiesPolicyRoute.Link>
         </span>
      </>
   );
}

export function ConsentManager({ children }: { children?: ReactNode }) {
   const locale = useLocale();
   const t = useTranslations('legal.consent');
   const tc = useTranslations('common');

   const messages = useMemo(
      () => ({
         [locale]: {
            common: {
               acceptAll: t('acceptAll'),
               rejectAll: t('rejectAll'),
               customize: t('customize'),
               save: t('save'),
               close: t('close')
            },
            cookieBanner: {
               title: t('bannerTitle'),
               description: t('bannerDescription')
            },
            consentManagerDialog: {
               title: t('dialogTitle'),
               description: t('dialogDescription')
            },
            consentTypes: {
               necessary: {
                  title: t('necessaryTitle'),
                  description: t('necessaryDescription')
               }
            },
            legalLinks: {
               privacyPolicy: tc('privacyPolicy'),
               cookiePolicy: tc('cookiesPolicy')
            }
         }
      }),
      [locale, t, tc]
   );

   const bannerDescription = (
      <ConsentDescription description={t('bannerDescription')} privacyPolicy={tc('privacyPolicy')} cookiePolicy={tc('cookiesPolicy')} />
   );
   const dialogDescription = (
      <ConsentDescription description={t('dialogDescription')} privacyPolicy={tc('privacyPolicy')} cookiePolicy={tc('cookiesPolicy')} />
   );

   return (
      <ConsentProvider
         options={{
            mode: consentMode,
            consentCategories: ['necessary'],
            colorScheme: 'system',
            storageConfig: {
               storageKey: consentStorageKey,
               defaultExpiryDays: 365
            },
            legalLinks: {
               privacyPolicy: {
                  href: privacyRoute.id,
                  target: '_self'
               },
               cookiePolicy: {
                  href: cookiesPolicyRoute.id,
                  target: '_self'
               }
            },
            i18n: {
               locale,
               detectBrowserLanguage: false,
               messages
            },
            theme: consentTheme,
            components: consentComponents
         }}
      >
         <ConsentTheme theme={consentTheme} colorScheme="system" />
         {children}
         <ConsentBanner.Root
            className="3xl:left-68! z-[1700] mb-3 px-3! pt-3! pb-(--content-offset-bottom)! [--consent-banner-max-width:min(40rem,calc(100vw_-_5rem))] sm:left-8! sm:mb-0 sm:p-4! md:left-12! lg:left-61! lg:pb-4!"
            uiSource="site-banner"
         >
            <ConsentBanner.Card
               aria-label={t('bannerTitle')}
               className="border-border bg-card/95 supports-backdrop-filter:bg-card/90 max-w-full overflow-hidden rounded-lg border shadow-2xl shadow-black/20 backdrop-blur"
            >
               <ConsentBanner.Header className="gap-2 px-4 py-4 sm:px-5">
                  <ConsentBanner.Title className={titleClassName}>{t('bannerTitle')}</ConsentBanner.Title>
                  <ConsentBanner.Description className={descriptionClassName} legalLinks={null}>
                     {bannerDescription}
                  </ConsentBanner.Description>
               </ConsentBanner.Header>
               <ConsentBanner.Footer className="border-border bg-secondary/60 flex-wrap items-stretch gap-2 border-t px-4 py-3 sm:px-5">
                  <ConsentBanner.FooterSubGroup className="min-w-0 flex-1 flex-wrap gap-2 [&_button]:min-w-32 [&_button]:flex-1">
                     <ConsentBanner.CustomizeButton>{t('details')}</ConsentBanner.CustomizeButton>
                     <ConsentBanner.RejectButton isPrimary>{t('gotIt')}</ConsentBanner.RejectButton>
                  </ConsentBanner.FooterSubGroup>
               </ConsentBanner.Footer>
            </ConsentBanner.Card>
         </ConsentBanner.Root>
         <ConsentDialog.Root uiSource="site-dialog">
            <ConsentDialog.Card className="border-border bg-card overflow-hidden rounded-lg border shadow-2xl shadow-black/25 [--consent-dialog-card-padding-mobile:1rem] [--consent-dialog-card-padding:1.25rem] [&_[data-testid=consent-dialog-content]]:pt-4">
               <ConsentDialog.Header className="border-border bg-secondary/60 border-b px-5 py-4">
                  <ConsentDialog.HeaderTitle className={titleClassName}>{t('dialogTitle')}</ConsentDialog.HeaderTitle>
                  <ConsentDialog.HeaderDescription className={descriptionClassName} legalLinks={null}>
                     {dialogDescription}
                  </ConsentDialog.HeaderDescription>
               </ConsentDialog.Header>
               <ConsentDialog.Content>
                  <div className="border-border bg-card rounded-lg border px-4 py-3">
                     <p className="text-foreground text-sm font-medium">{t('necessaryTitle')}</p>
                     <p className="text-muted-foreground mt-1 text-sm leading-6">{t('necessaryDescription')}</p>
                  </div>
               </ConsentDialog.Content>
               <ConsentDialog.Footer className="border-border bg-secondary/60 flex-wrap border-t px-5 py-3">
                  <ConsentBanner.RejectButton isPrimary>{t('gotIt')}</ConsentBanner.RejectButton>
               </ConsentDialog.Footer>
            </ConsentDialog.Card>
         </ConsentDialog.Root>
      </ConsentProvider>
   );
}
