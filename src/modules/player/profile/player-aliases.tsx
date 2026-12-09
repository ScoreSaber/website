'use client';

import { useState } from 'react';

import { Loader2 } from 'lucide-react';
import { FaChevronDown, FaTimes } from 'react-icons/fa';
import { toast } from 'sonner';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';

import { useAuth } from '@/modules/auth';
import { disableAlias, disableAllAliases } from '@/modules/player/actions/user/member';
import type { PlayerAliasControllerGetAliasesItem } from '@/shared/api/generated/ApiParams';
import Permissions from '@/shared/permissions';

export function PlayerAliases({ aliases, playerId }: { aliases: PlayerAliasControllerGetAliasesItem[]; playerId: string }) {
   const t = useTranslations();
   const { user } = useAuth();
   const isAdmin = Permissions.checkPermissionNumber(user?.permissions ?? 0, Permissions.security.ADMIN);
   const canDelete = user?.id === playerId || isAdmin;
   const [aliasList, setAliasList] = useState(aliases);
   const [pending, setPending] = useState<number | 'all' | null>(null);
   const activeAliases = aliasList.filter((alias) => !alias.disabled);
   const disabledAliases = isAdmin ? aliasList.filter((alias) => alias.disabled) : [];

   if (activeAliases.length === 0 && disabledAliases.length === 0) return null;

   async function disable(target: number | 'all') {
      setPending(target);
      const result = target === 'all' ? await disableAllAliases(playerId) : await disableAlias(playerId, target);
      setPending(null);

      if (!result.ok) {
         toast.error(target === 'all' ? t('player.failedToClearAliases') : t('player.failedToRemoveAlias'));
         return;
      }

      const ids = target === 'all' ? activeAliases.map((alias) => alias.id) : [target];
      setAliasList((current) =>
         isAdmin
            ? current.map((alias) => (ids.includes(alias.id) ? { ...alias, disabled: true } : alias))
            : current.filter((alias) => !ids.includes(alias.id))
      );
      toast.success(target === 'all' ? t('player.allAliasesCleared') : t('player.aliasRemoved'));
   }

   return (
      <Popover>
         <PopoverTrigger render={<Button variant="bare" size="bare" aria-label={t('player.viewPreviousNames')} />}>
            <FaChevronDown className="size-3" />
         </PopoverTrigger>
         <PopoverContent size="sm" className="w-auto min-w-48 cursor-default" align="start">
            {activeAliases.length > 0 && (
               <>
                  <div className="mb-2 flex items-center justify-between">
                     <p className="text-muted-foreground text-xs font-medium">{t('player.previousNames')}</p>
                     {canDelete && (
                        <Button
                           variant="ghost-icon"
                           size="bare"
                           onClick={() => disable('all')}
                           disabled={pending !== null}
                           className="relative cursor-pointer"
                        >
                           <span className={pending === 'all' ? 'invisible text-xs' : 'text-xs'}>{t('player.clearAllAliases')}</span>
                           {pending === 'all' && <Loader2 className="absolute size-3.5 animate-spin" />}
                        </Button>
                     )}
                  </div>
                  <ul className="flex flex-col gap-1">
                     {activeAliases.map((alias) => (
                        <li key={alias.id} className="flex items-center justify-between gap-2 text-sm">
                           <span>{alias.alias}</span>
                           {canDelete && (
                              <Button
                                 variant="ghost-icon"
                                 size="bare"
                                 onClick={() => disable(alias.id)}
                                 disabled={pending !== null}
                                 className="cursor-pointer"
                                 aria-label={t('player.removeAlias')}
                              >
                                 {pending === alias.id ? <Loader2 className="size-3 animate-spin" /> : <FaTimes className="size-3" />}
                              </Button>
                           )}
                        </li>
                     ))}
                  </ul>
               </>
            )}

            {disabledAliases.length > 0 && (
               <>
                  {activeAliases.length > 0 && <Separator className="my-2" />}
                  <p className="text-muted-foreground mb-2 text-xs font-medium">{t('player.disabledAliases')}</p>
                  <ul className="flex flex-col gap-1">
                     {disabledAliases.map((alias) => (
                        <li key={alias.id} className="text-muted-foreground/50 text-sm">
                           {alias.alias}
                        </li>
                     ))}
                  </ul>
               </>
            )}
         </PopoverContent>
      </Popover>
   );
}
