'use client';

import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { Check, ChevronsUpDown, CircleHelp, Plus } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';

import { refreshSession } from '@/modules/auth';
import { api } from '@/shared/api/ApiInstance';
import { REALM_COOKIE, ppv3Selected } from '@/shared/api/realm';
import { cn } from '@/shared/format/helpers';
import { queryApiData } from '@/shared/result/api';

export function RealmSwitcher({ onNavigateAction }: { onNavigateAction?: () => void }) {
   const t = useTranslations('sidebar');
   const router = useRouter();
   const [open, setOpen] = useState(false);
   const { data: available = true } = useQuery({
      queryKey: ['realms'],
      queryFn: () => queryApiData(api.realm.realmControllerGetRealms()),
      select: (realms) => realms.some((realm) => realm.name === 'PPv3' && realm.isAcceptingScores),
      enabled: open
   });
   const selected = available && ppv3Selected();

   function selectRealm(ppv3: boolean) {
      setOpen(false);
      if (selected === ppv3) return;
      document.cookie = ppv3 ? `${REALM_COOKIE}=; Path=/; Max-Age=0` : `${REALM_COOKIE}=Main; Path=/; SameSite=Lax`;
      onNavigateAction?.();
      void refreshSession(router);
   }

   return (
      <Popover open={open} onOpenChange={setOpen}>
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
                  disabled={!available}
                  aria-pressed={selected}
                  onClick={() => selectRealm(true)}
               >
                  <Check data-icon className={cn('text-primary', !selected && 'invisible')} />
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
