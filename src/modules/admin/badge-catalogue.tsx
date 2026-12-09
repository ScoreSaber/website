'use client';

import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { ImagePlus, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { createBadge, deleteBadge, getAdminBadges, updateBadge } from '@/modules/admin/actions/admin';
import type {
   AdminBadgeControllerCreateBadgeResponse,
   AdminBadgeControllerGetAllBadgesItem,
   AdminBadgeControllerGetAllBadgesResponse,
   AdminBadgeControllerDeleteBadgeResponse
} from '@/shared/api/generated/ApiParams';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';
import { unwrapAction } from '@/shared/result/action';

type BadgeDialogState =
   | { kind: 'closed' }
   | { kind: 'create' }
   | { kind: 'edit'; badge: AdminBadgeControllerGetAllBadgesItem }
   | { kind: 'delete'; badge: AdminBadgeControllerGetAllBadgesItem };

export function BadgeCatalogue({ initialBadges }: { initialBadges: AdminBadgeControllerGetAllBadgesResponse }) {
   const t = useTranslations('admin.badges');
   const query = useQuery({
      queryKey: ['admin', 'badges'],
      queryFn: async () => unwrapAction(await getAdminBadges()),
      initialData: initialBadges,
      staleTime: 0
   });
   const deleteAction = useActionMutation<AdminBadgeControllerDeleteBadgeResponse>();
   const [dialog, setDialog] = useState<BadgeDialogState>({ kind: 'closed' });

   const editorBadge = dialog.kind === 'edit' ? dialog.badge : null;
   const editorOpen = dialog.kind === 'create' || dialog.kind === 'edit';
   const deletingBadge = dialog.kind === 'delete' ? dialog.badge : null;

   function removeBadge() {
      if (!deletingBadge) return;
      deleteAction.run(
         () => deleteBadge(deletingBadge.id),
         t('deleted'),
         t('deleteFailed'),
         () => {
            setDialog({ kind: 'closed' });
            void query.refetch();
         }
      );
   }

   return (
      <section className="flex flex-col gap-3">
         <div className="flex items-start justify-between gap-3">
            <div>
               <h2 className="font-semibold">{t('title')}</h2>
               <p className="text-muted-foreground text-sm">{t('description')}</p>
            </div>
            <Button size="sm" onClick={() => setDialog({ kind: 'create' })}>
               <Plus data-icon="inline-start" />
               {t('create')}
            </Button>
         </div>

         {query.data.length === 0 ? (
            <div className="text-muted-foreground rounded-md border p-8 text-center text-sm">{t('empty')}</div>
         ) : (
            <div className="overflow-hidden rounded-md border">
               <div className="text-muted-foreground bg-muted/25 hidden grid-cols-[5rem_5rem_minmax(0,1fr)_8rem_5rem] gap-3 border-b px-4 py-2 text-xs font-medium sm:grid">
                  <span>{t('image')}</span>
                  <span>{t('id')}</span>
                  <span>{t('badgeDescription')}</span>
                  <span>{t('assignments')}</span>
                  <span className="sr-only">{t('actions')}</span>
               </div>
               {query.data.map((badge) => (
                  <div
                     key={badge.id}
                     className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-3 last:border-b-0 sm:grid-cols-[5rem_5rem_minmax(0,1fr)_8rem_5rem]"
                  >
                     <img src={badge.imageUrl} alt="" className="h-10 w-20 object-contain" />
                     <span className="text-muted-foreground hidden font-mono text-xs sm:block">{badge.id}</span>
                     <div className="min-w-0">
                        <p className="text-sm break-words">{badge.description}</p>
                        <p className="text-muted-foreground text-xs sm:hidden">
                           {t('mobileMetadata', { id: badge.id, count: badge.assignmentCount })}
                        </p>
                     </div>
                     <span className="text-muted-foreground hidden text-sm tabular-nums sm:block">{badge.assignmentCount}</span>
                     <div className="flex justify-end gap-1">
                        <Button
                           type="button"
                           size="icon-sm"
                           variant="ghost"
                           onClick={() => setDialog({ kind: 'edit', badge })}
                           aria-label={t('edit')}
                        >
                           <Pencil data-icon />
                        </Button>
                        <Button
                           type="button"
                           size="icon-sm"
                           variant="destructive-ghost"
                           onClick={() => setDialog({ kind: 'delete', badge })}
                           aria-label={t('delete')}
                        >
                           <Trash2 data-icon />
                        </Button>
                     </div>
                  </div>
               ))}
            </div>
         )}

         <BadgeEditorDialog
            key={dialog.kind === 'edit' ? dialog.badge.id : dialog.kind}
            badge={editorBadge}
            open={editorOpen}
            onOpenChangeAction={(open) => !open && setDialog({ kind: 'closed' })}
            onSavedAction={() => {
               setDialog({ kind: 'closed' });
               void query.refetch();
            }}
         />
         <ConfirmDialog
            open={deletingBadge != null}
            onOpenChangeAction={(open) => !open && setDialog({ kind: 'closed' })}
            title={t('deleteTitle')}
            description={t('deleteDescription', { count: deletingBadge?.assignmentCount ?? 0 })}
            confirmLabel={t('delete')}
            variant="destructive"
            pending={deleteAction.isPending}
            onConfirmAction={removeBadge}
         />
      </section>
   );
}

function BadgeEditorDialog({
   badge,
   open,
   onOpenChangeAction,
   onSavedAction
}: {
   badge: AdminBadgeControllerGetAllBadgesItem | null;
   open: boolean;
   onOpenChangeAction: (open: boolean) => void;
   onSavedAction: () => void;
}) {
   const t = useTranslations('admin.badges');
   const tCommon = useTranslations('common');
   const action = useActionMutation<AdminBadgeControllerCreateBadgeResponse>();
   const [description, setDescription] = useState(badge?.description ?? '');
   const [image, setImage] = useState<File | null>(null);
   const creating = badge == null;
   const trimmedDescription = description.trim();
   const canSubmit = trimmedDescription.length > 0 && (!creating || image != null);

   function submit() {
      if (!canSubmit) return;
      const formData = new FormData();
      formData.set('description', trimmedDescription);
      if (image) formData.set('image', image);
      action.run(
         () => (badge ? updateBadge(badge.id, formData) : createBadge(formData)),
         creating ? t('created') : t('updated'),
         creating ? t('createFailed') : t('updateFailed'),
         onSavedAction
      );
   }

   return (
      <Dialog open={open} onOpenChange={onOpenChangeAction}>
         <DialogContent>
            <form
               onSubmit={(event) => {
                  event.preventDefault();
                  submit();
               }}
               className="flex flex-col gap-4"
            >
               <DialogHeader>
                  <DialogTitle>{creating ? t('createTitle') : t('editTitle')}</DialogTitle>
                  <DialogDescription>{creating ? t('createDescription') : t('editDescription')}</DialogDescription>
               </DialogHeader>
               <div className="flex flex-col gap-1.5">
                  <Label htmlFor="badge-description">{t('badgeDescription')}</Label>
                  <Input
                     id="badge-description"
                     value={description}
                     onChange={(event) => setDescription(event.target.value)}
                     maxLength={128}
                     required
                  />
               </div>
               <div className="flex flex-col gap-1.5">
                  <Label htmlFor="badge-image">{creating ? t('image') : t('replacementImage')}</Label>
                  <Input
                     id="badge-image"
                     type="file"
                     accept="image/png,image/jpeg,image/webp,image/gif"
                     required={creating}
                     onChange={(event) => setImage(event.target.files?.[0] ?? null)}
                  />
                  <p className="text-muted-foreground text-xs">{image ? image.name : creating ? t('imageRequirements') : t('keepCurrentImage')}</p>
               </div>
               {badge && !image && (
                  <div className="flex items-center gap-3 rounded-md border p-3">
                     <img src={badge.imageUrl} alt="" className="h-10 w-20 object-contain" />
                     <span className="text-muted-foreground text-xs">{t('currentImage')}</span>
                  </div>
               )}
               <DialogFooter>
                  <Button type="button" variant="secondary" onClick={() => onOpenChangeAction(false)}>
                     {tCommon('cancel')}
                  </Button>
                  <Button type="submit" disabled={action.isPending || !canSubmit}>
                     {action.isPending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <ImagePlus data-icon="inline-start" />}
                     {creating ? t('create') : t('save')}
                  </Button>
               </DialogFooter>
            </form>
         </DialogContent>
      </Dialog>
   );
}
