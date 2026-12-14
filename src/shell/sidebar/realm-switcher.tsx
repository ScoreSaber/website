'use client';

import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { Link, useRouter } from '@tanstack/react-router';
import { Check, ChevronsUpDown, CircleHelp, LockKeyhole, Plus } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';

import { refreshSession, useAuth } from '@/modules/auth';
import { api } from '@/shared/api/ApiInstance';
import { REALM_COOKIE, ppv3Selected } from '@/shared/api/realm';
import { cn } from '@/shared/format/helpers';
import Permissions from '@/shared/permissions';
import { queryApiData } from '@/shared/result/api';

export function RealmSwitcher({ onNavigateAction }: { onNavigateAction?: () => void }) {
   const t = useTranslations('sidebar');
   const router = useRouter();
   const { user } = useAuth();
   const [open, setOpen] = useState(false);
   const eligible = !!user && Permissions.checkPermissionNumber(user.permissions, Permissions.groups.PP_EARLY_ACCESS);
   const realms = useQuery({
      queryKey: ['realms', user?.id],
      queryFn: () => queryApiData(api.realm.realmControllerGetRealms()),
      enabled: eligible
   });
   const available = realms.data?.some((realm) => realm.name === 'PPv3' && realm.isAcceptingScores);
   const showTeaser = !eligible || available === false;
   const selected = !showTeaser && ppv3Selected();

   function selectRealm(ppv3: boolean) {
      setOpen(false);
      if (selected === ppv3) return;
      document.cookie = ppv3 ? `${REALM_COOKIE}=PPv3; Path=/; SameSite=Lax` : `${REALM_COOKIE}=; Path=/; Max-Age=0`;
      onNavigateAction?.();
      void refreshSession(router);
   }

   return (
      <Popover
         open={open}
         onOpenChange={(next) => {
            setOpen(next);
            if (next && realms.isStale && !realms.isFetching) void realms.refetch();
         }}
      >
         <PopoverTrigger
            render={<Button variant="muted" size="icon-xs" className="-mr-2 ml-auto cursor-pointer xl:mr-0" aria-label={t('switchRealm')} />}
         >
            <ChevronsUpDown data-icon />
         </PopoverTrigger>
         <PopoverContent side="right" align="start" collisionPadding={16} size="sm" className="w-44 xl:w-56">
            <div className="mb-2 flex items-center justify-between">
               <p className="text-muted-foreground cursor-default text-xs font-medium select-none">{t('activeRealm')}</p>
               <Button
                  render={<a href="https://www.patreon.com/posts/157688806" target="_blank" rel="noreferrer" />}
                  nativeButton={false}
                  variant="muted"
                  size="icon-xs"
                  className="cursor-pointer"
               >
                  <CircleHelp data-icon />
               </Button>
            </div>
            <div className="flex flex-col gap-1">
               <Button
                  variant="ghost"
                  size="sm"
                  className="w-full cursor-pointer justify-start"
                  nativeButton={!showTeaser}
                  render={showTeaser ? <Link to="/ppv3" onClick={onNavigateAction} /> : undefined}
                  disabled={!showTeaser && !available && !selected}
                  aria-pressed={showTeaser ? undefined : selected}
                  onClick={showTeaser ? undefined : () => selectRealm(true)}
               >
                  {showTeaser ? (
                     <LockKeyhole data-icon className="text-muted-foreground" />
                  ) : (
                     <Check data-icon className={cn('text-primary', !selected && 'invisible')} />
                  )}
                  {t('ppv3')}
               </Button>
               <Button
                  variant="ghost"
                  size="sm"
                  className="w-full cursor-pointer justify-start"
                  aria-pressed={!selected}
                  onClick={() => selectRealm(false)}
               >
                  <Check data-icon className={cn('text-primary', selected && 'invisible')} />
                  {t('main')}
               </Button>
            </div>
            <Separator className="my-3" />
            <Button variant="ghost" size="sm" disabled className="w-full justify-start">
               <Plus data-icon />
               {t('joinRealm')}
            </Button>
         </PopoverContent>
      </Popover>
   );
}
