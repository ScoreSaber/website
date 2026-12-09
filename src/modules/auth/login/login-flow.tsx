'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useLayoutEffect, useRef, useState } from 'react';

import { ArrowLeft, Fingerprint, KeyRound, Loader2, UserRoundPlus } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { EmailLoginForm } from '@/modules/auth/login/email-login-form';
import { LoginProviderPicker } from '@/modules/auth/login/login-provider-picker';
import { PasswordLoginForm } from '@/modules/auth/login/password-login-form';
import { SignupForm } from '@/modules/auth/login/signup-form';
import { usePasskeyLogin } from '@/modules/auth/login/use-passkey-login';
import { Icons } from '@/shared/components/icons';
import { cn } from '@/shared/format/helpers';

export type LoginPanel = 'providers' | 'email' | 'password' | 'signup';

interface LoginFlowProps {
   steamHref: string;
   patreonHref: string;
   discordHref: string;
   redirectTo: string;
   activePanel: LoginPanel;
   onPanelChange: (panel: LoginPanel) => void;
   passwordInitialMode?: 'login' | 'reset';
}

export function LoginFlow({
   steamHref,
   patreonHref,
   discordHref,
   redirectTo,
   activePanel,
   onPanelChange,
   passwordInitialMode = 'login'
}: LoginFlowProps) {
   const t = useTranslations();
   const [panelHeight, setPanelHeight] = useState(176);
   const [formKey, setFormKey] = useState(0);
   const panelRefs = useRef<Partial<Record<LoginPanel, HTMLDivElement | null>>>({});
   const passkeyLogin = usePasskeyLogin(redirectTo);

   useLayoutEffect(() => {
      const panel = panelRefs.current[activePanel];

      if (!panel) {
         return;
      }

      const updateHeight = () => setPanelHeight(panel.offsetHeight);

      updateHeight();

      const observer = new ResizeObserver(updateHeight);
      observer.observe(panel);

      return () => observer.disconnect();
   }, [activePanel, formKey]);

   const goBackToProviders = () => {
      onPanelChange('providers');
      setFormKey((currentKey) => currentKey + 1);
   };

   const panelStyle: CSSProperties & Record<'--panel-height', string> = {
      '--panel-height': `${panelHeight}px`
   };

   const formPanel = (panel: LoginPanel, title: ReactNode, content: ReactNode) => (
      <div
         ref={(node) => {
            panelRefs.current[panel] = node;
         }}
         className={cn(
            'ease-snappy transition-transform-opacity absolute inset-x-0 top-0 flex justify-center duration-300',
            activePanel === panel ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
         )}
         aria-hidden={activePanel !== panel}
         inert={activePanel !== panel}
      >
         <div className="flex w-full max-w-sm flex-col gap-4 text-left">
            <div className="flex items-center gap-3">
               <Button type="button" variant="muted" size="icon-sm" pill aria-label={t('common.back')} onClick={goBackToProviders}>
                  <ArrowLeft data-icon />
               </Button>
               <h2 className="flex items-center gap-2 text-lg font-semibold text-balance">{title}</h2>
            </div>

            {content}
         </div>
      </div>
   );

   return (
      <div className="ease-snappy transition-height relative h-(--panel-height) w-full max-w-xl overflow-hidden duration-300" style={panelStyle}>
         <div
            ref={(node) => {
               panelRefs.current.providers = node;
            }}
            className={cn(
               'ease-snappy transition-transform-opacity absolute inset-x-0 top-0 flex justify-center duration-300',
               activePanel === 'providers' ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0'
            )}
            aria-hidden={activePanel !== 'providers'}
            inert={activePanel !== 'providers'}
         >
            <div className="flex w-full flex-col items-center gap-3">
               <LoginProviderPicker
                  steamHref={steamHref}
                  patreonHref={patreonHref}
                  discordHref={discordHref}
                  onPasswordSelect={() => onPanelChange('password')}
                  onMetaSelect={() => onPanelChange('email')}
               />

               <div className="text-muted-foreground flex items-center gap-1 text-sm">
                  <Button
                     type="button"
                     variant="ghost"
                     size="sm"
                     disabled={passkeyLogin.isPending}
                     onClick={() => passkeyLogin.mutate()}
                     className="cursor-pointer"
                  >
                     {passkeyLogin.isPending ? (
                        <Loader2 data-icon="inline-start" className="animate-spin" />
                     ) : (
                        <Fingerprint data-icon="inline-start" />
                     )}
                     {t('login.passkey.method')}
                  </Button>
               </div>
            </div>
         </div>

         {formPanel(
            'email',
            <>
               <Icons.meta className="size-5 fill-current" aria-hidden />
               {t('login.email.title')}
            </>,
            <EmailLoginForm key={`email-${formKey}`} redirectTo={redirectTo} onSignupSelect={() => onPanelChange('signup')} />
         )}

         {formPanel(
            'password',
            <>
               <KeyRound className="size-5" aria-hidden />
               {t('login.password.title')}
            </>,
            <PasswordLoginForm
               key={`password-${formKey}`}
               redirectTo={redirectTo}
               initialMode={passwordInitialMode}
               onSignupSelect={() => onPanelChange('signup')}
            />
         )}

         {formPanel(
            'signup',
            <>
               <UserRoundPlus className="size-5" aria-hidden />
               {t('login.signup.title')}
            </>,
            <SignupForm key={`signup-${formKey}`} redirectTo={redirectTo} onSignInSelect={goBackToProviders} />
         )}
      </div>
   );
}
