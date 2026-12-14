'use client';

import { useState } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { getPermissionsList } from '@/modules/player/actions/permission/admin';
import { updatePermissions } from '@/modules/player/actions/user/admin';
import { unwrapAction } from '@/shared/result/action';

interface Permission {
   name: string;
   value: number;
}

type UpdatePermissionsResult = Extract<Awaited<ReturnType<typeof updatePermissions>>, { ok: true }>['value'];

const PERMISSION_ORDER = ['PANDA', 'ADMIN', 'QATHead', 'CCTHead', 'NAT', 'RT', 'RTR', 'QAT', 'CAT', 'CCT', 'PPV3', 'PP_EARLY_ACCESS', 'DEV'];

export function PlayerPermissionEditor({
   open,
   onOpenChangeAction,
   playerId,
   playerPermissions,
   currentUserPermissions,
   isOwnProfile
}: {
   open: boolean;
   onOpenChangeAction: (open: boolean) => void;
   playerId: string;
   playerPermissions: number;
   currentUserPermissions: number;
   isOwnProfile: boolean;
}) {
   const [syncedPermissions, setSyncedPermissions] = useState(playerPermissions);
   const [serverPermissions, setServerPermissions] = useState(playerPermissions);

   if (playerPermissions !== syncedPermissions) {
      setSyncedPermissions(playerPermissions);
      setServerPermissions(playerPermissions);
   }

   return (
      <Dialog open={open} onOpenChange={onOpenChangeAction}>
         <DialogContent>
            <PermissionEditorBody
               playerId={playerId}
               serverPermissions={serverPermissions}
               currentUserPermissions={currentUserPermissions}
               isOwnProfile={isOwnProfile}
               onSaved={(permissions) => {
                  setServerPermissions(permissions);
                  onOpenChangeAction(false);
               }}
               onCancel={() => onOpenChangeAction(false)}
            />
         </DialogContent>
      </Dialog>
   );
}

function PermissionEditorBody({
   playerId,
   serverPermissions,
   currentUserPermissions,
   isOwnProfile,
   onSaved,
   onCancel
}: {
   playerId: string;
   serverPermissions: number;
   currentUserPermissions: number;
   isOwnProfile: boolean;
   onSaved: (permissions: number) => void;
   onCancel: () => void;
}) {
   const t = useTranslations();
   const queryClient = useQueryClient();
   const [draftPermissions, setDraftPermissions] = useState(serverPermissions);
   const mutation = useActionMutation<UpdatePermissionsResult>();
   const pending = mutation.isPending;
   const {
      data: permissions,
      isLoading,
      error
   } = useQuery({
      queryKey: ['permissionsList'],
      queryFn: async () => unwrapAction(await getPermissionsList()),
      staleTime: 24 * 60 * 60 * 1000
   });
   const refreshPermissions = () => queryClient.invalidateQueries({ queryKey: ['permissionsList'] });

   const has = (mask: number, permission: Permission) => (mask & permission.value) === permission.value;
   const add = permissions?.filter((permission) => has(draftPermissions, permission) && !has(serverPermissions, permission)).map((p) => p.name) ?? [];
   const remove =
      permissions?.filter((permission) => !has(draftPermissions, permission) && has(serverPermissions, permission)).map((p) => p.name) ?? [];
   const hasActualPanda = permissions?.some((permission) => permission.name === 'PANDA' && has(currentUserPermissions, permission)) ?? false;
   const visiblePermissions = permissions
      ?.filter((permission) => {
         if (permission.name !== 'ADMIN' && permission.name !== 'PANDA') return true;
         if (has(draftPermissions, permission) || has(currentUserPermissions, permission)) return true;
         return permission.name === 'ADMIN' && hasActualPanda;
      })
      .toSorted(comparePermissions);
   const canModify = (permission: Permission) => {
      if (permission.name === 'PANDA') return false;
      if (permission.name === 'ADMIN') return hasActualPanda && !isOwnProfile;
      return true;
   };

   function save() {
      mutation.mutate(() => updatePermissions(playerId, add.length > 0 ? add : undefined, remove.length > 0 ? remove : undefined), {
         onSuccess: (result) => {
            toast.success(t('player.permissionsUpdated'));
            onSaved(result.permissions);
         },
         onError: () => toast.error(t('player.failedToUpdatePermissions'))
      });
   }

   return (
      <>
         <DialogHeader>
            <DialogTitle>{t('player.managePermissions')}</DialogTitle>
            <DialogDescription>{t('player.togglePermissions')}</DialogDescription>
         </DialogHeader>

         {isLoading ? (
            <div className="flex items-center justify-center py-8">
               <Loader2 className="text-muted-foreground size-5 animate-spin" />
            </div>
         ) : error ? (
            <div className="flex flex-col gap-3 py-4 text-center">
               <p className="text-destructive text-sm">{t('player.failedToLoadPermissions')}</p>
               <Button variant="secondary" size="sm" onClick={refreshPermissions} className="cursor-pointer">
                  {t('common.retry')}
               </Button>
            </div>
         ) : (
            visiblePermissions && (
               <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                     <span className="text-muted-foreground text-xs">{t('player.permissionCount', { count: visiblePermissions.length })}</span>
                     <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={refreshPermissions}
                        disabled={pending}
                        aria-label={t('player.refreshPermissionsList')}
                        className="cursor-pointer"
                     >
                        <RefreshCw data-icon />
                     </Button>
                  </div>
                  <ScrollArea className="max-h-64">
                     <div className="grid gap-2 pr-3">
                        {visiblePermissions.map((permission) => (
                           <Label key={permission.name} variant="option">
                              <Checkbox
                                 checked={has(draftPermissions, permission)}
                                 onCheckedChange={(checked) =>
                                    setDraftPermissions((current) => (checked === true ? current | permission.value : current & ~permission.value))
                                 }
                                 disabled={pending || !canModify(permission)}
                              />
                              <span>{permission.name}</span>
                           </Label>
                        ))}
                     </div>
                  </ScrollArea>
               </div>
            )
         )}

         <DialogFooter>
            <Button variant="outline" onClick={onCancel} disabled={pending}>
               {t('common.cancel')}
            </Button>
            <Button onClick={save} disabled={pending || (add.length === 0 && remove.length === 0)} className="relative cursor-pointer">
               <span className={pending ? 'invisible' : undefined}>{t('common.save')}</span>
               {pending && <Loader2 className="absolute animate-spin" />}
            </Button>
         </DialogFooter>
      </>
   );
}

function comparePermissions(a: Permission, b: Permission) {
   const left = PERMISSION_ORDER.indexOf(a.name);
   const right = PERMISSION_ORDER.indexOf(b.name);

   if (left !== -1 && right !== -1) return left - right;
   if (left !== -1) return -1;
   if (right !== -1) return 1;
   return a.name.localeCompare(b.name);
}
