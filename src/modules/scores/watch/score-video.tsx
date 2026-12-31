'use client';

import { useState } from 'react';

import { Pencil, Trash2 } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { useAuth } from '@/modules/auth';
import { setScoreVideo } from '@/modules/scores/actions/member';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';
import { Icons } from '@/shared/components/icons';
import Permissions from '@/shared/permissions';

interface ScoreVideoProps {
   scoreId: number;
   playerId: string;
   youtubeId: string | null;
}

export function ScoreVideo({ scoreId, playerId, youtubeId }: ScoreVideoProps) {
   const t = useTranslations('score.video');
   const { user } = useAuth();
   const own = user?.id === playerId;
   const canRemove = youtubeId !== null && Permissions.checkPermissionNumber(user?.permissions ?? 0, Permissions.groups.COMMENT_MODERATION);

   return (
      <span className="inline-flex items-center gap-0.5">
         {youtubeId && (
            <Tooltip>
               <TooltipTrigger
                  render={
                     <Button
                        variant="ghost"
                        size="icon-xs"
                        nativeButton={false}
                        className="cursor-pointer"
                        aria-label={t('watch')}
                        render={<a href={`https://youtu.be/${youtubeId}`} target="_blank" rel="noopener noreferrer" />}
                     />
                  }
               >
                  <Icons.youtube className="fill-brand-youtube size-5" />
               </TooltipTrigger>
               <TooltipContent>{t('watch')}</TooltipContent>
            </Tooltip>
         )}
         {(own || canRemove) && <EditScoreVideo scoreId={scoreId} youtubeId={youtubeId} own={own} />}
      </span>
   );
}

function EditScoreVideo({ scoreId, youtubeId, own }: { scoreId: number; youtubeId: string | null; own: boolean }) {
   const t = useTranslations('score.video');
   const action = useActionMutation();
   const [open, setOpen] = useState(false);
   const [url, setUrl] = useState('');
   const removing = youtubeId !== null && (!own || url.trim() === '');

   let label = t('add');
   if (youtubeId) label = own ? t('edit') : t('remove');

   function handleOpen() {
      setUrl(youtubeId ? `https://youtu.be/${youtubeId}` : '');
      setOpen(true);
   }

   return (
      <>
         <Tooltip>
            <TooltipTrigger
               render={<Button type="button" variant="muted" size="icon-xs" className="cursor-pointer" aria-label={label} onClick={handleOpen} />}
            >
               {!youtubeId && <Icons.youtube className="size-5 fill-current" />}
               {youtubeId && (own ? <Pencil /> : <Trash2 className="-translate-y-px" />)}
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
         </Tooltip>
         <ConfirmDialog
            open={open}
            onOpenChangeAction={setOpen}
            title={label}
            description={own ? t('description') : t('removeDescription')}
            confirmLabel={removing ? t('remove') : t('save')}
            variant={removing ? 'destructive' : 'default'}
            pending={action.isPending}
            textInput={
               own
                  ? {
                       label: t('link'),
                       value: url,
                       onValueChangeAction: setUrl,
                       placeholder: 'https://youtu.be/…',
                       required: youtubeId === null
                    }
                  : undefined
            }
            onConfirmAction={() =>
               action.run(
                  () => setScoreVideo({ data: { id: scoreId, url: removing ? null : url } }),
                  removing ? t('removed') : t('saved'),
                  removing ? t('failedToRemove') : t('failedToSave'),
                  () => setOpen(false)
               )
            }
         />
      </>
   );
}
