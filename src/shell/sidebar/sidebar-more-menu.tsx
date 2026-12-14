'use client';

import { useState, useTransition } from 'react';

import { getRouteApi, Link, useRouter } from '@tanstack/react-router';
import { Book, ChevronRight, Cookie, Copyright, ExternalLink, Loader2, LogOut, Scale, Settings, Shield, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';

import { useAuth } from '@/modules/auth';
import { logout } from '@/modules/auth/actions/member';
import { ppv3Selected } from '@/shared/api/realm';
import Permissions from '@/shared/permissions';
import { githubLink } from '@/shell/nav-data';
import { SidebarAppSettings } from '@/shell/sidebar/sidebar-app-settings';

const privacyRoute = getRouteApi('/legal/privacy');
const copyrightRoute = getRouteApi('/legal/copyright');
const cookiesPolicyRoute = getRouteApi('/legal/cookies-policy');
const settingsAccountRoute = getRouteApi('/settings/account');

type SidebarMoreMenuProps = {
   trigger: React.ReactElement;
   side?: 'top' | 'right' | 'bottom' | 'left';
   align?: 'start' | 'center' | 'end';
};

export function SidebarMoreMenu({ trigger, side = 'top', align = 'end' }: SidebarMoreMenuProps) {
   const { user } = useAuth();
   const router = useRouter();
   const [open, setOpen] = useState(false);
   const [isLanguageOpen, setIsLanguageOpen] = useState(false);
   const [isLegalOpen, setIsLegalOpen] = useState(false);
   const [pending, startTransition] = useTransition();
   const t = useTranslations();
   const isAdmin = !!user && Permissions.checkPermissionNumber(user.permissions, Permissions.security.ADMIN);

   function handleLogout() {
      startTransition(async () => {
         const leaveMirror = ppv3Selected();
         await logout();
         if (leaveMirror) window.location.reload();
         else await router.invalidate();
      });
   }

   function handleOpenChange(nextOpen: boolean) {
      if (!nextOpen && (isLanguageOpen || isLegalOpen)) return;
      setOpen(nextOpen);
   }

   function closeMenu() {
      setIsLegalOpen(false);
      setOpen(false);
   }

   return (
      <Popover open={open} onOpenChange={handleOpenChange}>
         <PopoverTrigger render={trigger} />
         <PopoverContent side={side} align={align} collisionPadding={16} size="flush" className="w-68 sm:w-70">
            <div className="flex flex-col gap-3 p-3">
               <SidebarAppSettings isLanguageOpen={isLanguageOpen} onLanguageOpenChangeAction={setIsLanguageOpen} />

               <Separator />
               <div className="flex flex-col gap-1">
                  <Button
                     render={<a href="https://docs.scoresaber.com" target="_blank" rel="noreferrer" onClick={() => setOpen(false)} />}
                     nativeButton={false}
                     variant="menu"
                     size="menu"
                     className="cursor-pointer"
                  >
                     <span className="flex min-w-0 items-center gap-2">
                        <Book data-icon />
                        <span className="truncate">{t('nav.apiDocs')}</span>
                     </span>
                     <ExternalLink data-icon className="ml-auto" aria-hidden="true" />
                  </Button>
                  <Button
                     render={<a href={githubLink.href} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} />}
                     nativeButton={false}
                     variant="menu"
                     size="menu"
                     className="cursor-pointer"
                  >
                     <span className="flex min-w-0 items-center gap-2">
                        <githubLink.Icon data-icon className="fill-current" aria-hidden="true" />
                        <span className="truncate">{githubLink.label}</span>
                     </span>
                     <ExternalLink data-icon className="ml-auto" aria-hidden="true" />
                  </Button>
                  <Popover open={isLegalOpen} onOpenChange={setIsLegalOpen}>
                     <PopoverTrigger render={<Button variant="menu" size="menu" />}>
                        <Scale data-icon />
                        <span className="flex-1 text-left">{t('sidebar.legal')}</span>
                        <ChevronRight data-icon className="ml-auto" aria-hidden="true" />
                     </PopoverTrigger>
                     <PopoverContent side="right" align="start" collisionPadding={16} size="xs" className="w-56">
                        <div className="flex flex-col gap-1">
                           <Button
                              render={<privacyRoute.Link onClick={closeMenu} />}
                              nativeButton={false}
                              variant="menu"
                              size="menu"
                              className="cursor-pointer"
                           >
                              <span className="flex min-w-0 items-center gap-2">
                                 <Shield data-icon />
                                 <span className="truncate">{t('common.privacyPolicy')}</span>
                              </span>
                           </Button>
                           <Button
                              render={<cookiesPolicyRoute.Link onClick={closeMenu} />}
                              nativeButton={false}
                              variant="menu"
                              size="menu"
                              className="cursor-pointer"
                           >
                              <span className="flex min-w-0 items-center gap-2">
                                 <Cookie data-icon />
                                 <span className="truncate">{t('common.cookiesPolicy')}</span>
                              </span>
                           </Button>
                           <Button
                              render={<copyrightRoute.Link onClick={closeMenu} />}
                              nativeButton={false}
                              variant="menu"
                              size="menu"
                              className="cursor-pointer"
                           >
                              <span className="flex min-w-0 items-center gap-2">
                                 <Copyright data-icon />
                                 <span className="truncate">{t('sidebar.copyrightTakedowns')}</span>
                              </span>
                           </Button>
                        </div>
                     </PopoverContent>
                  </Popover>
               </div>
            </div>

            {user && (
               <>
                  <Separator />
                  <div className="flex flex-col gap-1 p-2">
                     {isAdmin && (
                        <Button
                           render={<Link to="/admin" onClick={() => setOpen(false)} />}
                           nativeButton={false}
                           variant="menu"
                           size="menu"
                           className="cursor-pointer"
                        >
                           <ShieldCheck data-icon />
                           {t('sidebar.administration')}
                        </Button>
                     )}
                     <Button
                        render={<settingsAccountRoute.Link onClick={() => setOpen(false)} />}
                        nativeButton={false}
                        variant="menu"
                        size="menu"
                        className="cursor-pointer"
                     >
                        <Settings data-icon />
                        {t('sidebar.settings')}
                     </Button>
                     <Button variant="menu" size="menu" onClick={handleLogout} disabled={pending} className="cursor-pointer">
                        {pending ? <Loader2 data-icon className="animate-spin" /> : <LogOut data-icon />}
                        {t('sidebar.logOut')}
                     </Button>
                  </div>
               </>
            )}
         </PopoverContent>
      </Popover>
   );
}
