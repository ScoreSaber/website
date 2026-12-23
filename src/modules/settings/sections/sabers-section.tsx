'use client';

import { useState } from 'react';

import { getRouteApi } from '@tanstack/react-router';
import { LogIn, Trash2 } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { useAuth } from '@/modules/auth';
import { deleteSaber } from '@/modules/settings/actions/sabers';
import type { SaberControllerListSabersResponse } from '@/shared/api/generated/ApiParams';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';

const loginRoute = getRouteApi('/login');
const sabersRoute = getRouteApi('/settings/sabers');

type PlayerSaber = SaberControllerListSabersResponse['sabers'][number];

export function SabersSection({ sabers }: { sabers: PlayerSaber[] | null }) {
   const t = useTranslations();
   const { user } = useAuth();
   const deleteMutation = useActionMutation<{ success: boolean }>();
   const [deleting, setDeleting] = useState<PlayerSaber | null>(null);

   if (!user) {
      return (
         <div className="flex flex-col items-center justify-center py-12">
            <Button nativeButton={false} className="cursor-pointer" render={<loginRoute.Link search={{ redirectTo: sabersRoute.id }} />}>
               <LogIn data-icon="inline-start" />
               {t('sidebar.logIn')}
            </Button>
         </div>
      );
   }

   return (
      <>
         <Card variant="settings" size="sm">
            <CardHeader>
               <div className="min-w-0">
                  <CardTitle>{t('settings.sabers.title')}</CardTitle>
                  <p className="text-muted-foreground mt-1 text-sm text-pretty">{t('settings.sabers.description')}</p>
               </div>
            </CardHeader>
            <CardContent>
               {!sabers?.length ? (
                  <p className="text-muted-foreground py-6 text-center text-sm">
                     {sabers ? t('settings.sabers.empty') : t('settings.sabers.loadFailed')}
                  </p>
               ) : (
                  <ul className="flex flex-col gap-2">
                     {sabers.map((saber) => (
                        <li
                           key={saber.saberId}
                           className="border-border/60 bg-background/40 flex items-center justify-between gap-3 rounded-md border px-4 py-2.5"
                        >
                           <div className="flex min-w-0 items-center gap-2">
                              <span className="truncate text-sm font-medium">{saber.name}</span>
                              {saber.state === 'FAILED' ? (
                                 <Badge variant="destructive">{t('settings.sabers.failed')}</Badge>
                              ) : (
                                 saber.state !== 'READY' && <Badge variant="secondary">{t('settings.sabers.converting')}</Badge>
                              )}
                           </div>
                           <Button
                              type="button"
                              variant="destructive-outline"
                              size="sm"
                              onClick={() => setDeleting(saber)}
                              className="shrink-0 cursor-pointer"
                           >
                              <Trash2 data-icon="inline-start" />
                              {t('settings.sabers.delete')}
                           </Button>
                        </li>
                     ))}
                  </ul>
               )}
            </CardContent>
         </Card>

         <ConfirmDialog
            open={deleting !== null}
            onOpenChangeAction={(open) => !open && setDeleting(null)}
            title={t('settings.sabers.delete')}
            description={t('settings.sabers.deleteDesc', { name: deleting?.name ?? '' })}
            confirmLabel={t('settings.sabers.delete')}
            pending={deleteMutation.isPending}
            variant="destructive"
            onConfirmAction={() =>
               deleting &&
               deleteMutation.run(
                  () => deleteSaber({ data: deleting.saberId }),
                  t('settings.sabers.deleted'),
                  t('settings.sabers.deleteFailed'),
                  () => setDeleting(null)
               )
            }
         />
      </>
   );
}
