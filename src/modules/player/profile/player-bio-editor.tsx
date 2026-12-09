'use client';

import { useState } from 'react';

import { FaPen } from 'react-icons/fa';
import { toast } from 'sonner';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { PlayerBio } from '@/modules/player/profile/player-bio';
import { updateBio } from '@/modules/settings/actions/account';
import { dynamic } from '@/shared/components/dynamic';
import { sanitizeRichTextHtml } from '@/shared/rich-text';

const BIO_MAX_LENGTH = 4096;
const BioEditorForm = dynamic(() => import('@/shared/components/bio-editor-form').then((mod) => mod.BioEditorForm));

export function PlayerBioEditor({ bio }: { bio: string }) {
   const t = useTranslations();
   const [editing, setEditing] = useState(false);
   const [value, setValue] = useState(bio);
   const mutation = useActionMutation();

   if (!editing) {
      return (
         <div className="group relative">
            {bio ? <PlayerBio sanitizedBio={sanitizeRichTextHtml(bio)} /> : <p className="text-muted-foreground text-sm">{t('player.noBioSet')}</p>}
            <span className="absolute top-0 right-0 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
               <Button variant="ghost" size="icon-xs" aria-label={t('common.edit')} onClick={() => setEditing(true)}>
                  <FaPen data-icon />
               </Button>
            </span>
         </div>
      );
   }

   const invalid = value.length > BIO_MAX_LENGTH;

   return (
      <BioEditorForm
         value={value}
         onValueChangeAction={setValue}
         placeholder={t('player.writeBio')}
         countLabel={t('settings.account.bioCount', { count: value.length, max: BIO_MAX_LENGTH })}
         saveLabel={t('common.save')}
         saveDisabled={mutation.isPending || invalid}
         savePending={mutation.isPending}
         onSaveAction={() =>
            mutation.mutate(() => updateBio(value), {
               onSuccess: () => {
                  toast.success(t('player.bioUpdated'));
                  setEditing(false);
               }
            })
         }
         invalid={invalid}
         cancelLabel={t('common.cancel')}
         onCancelAction={() => {
            setValue(bio);
            mutation.reset();
            setEditing(false);
         }}
         error={mutation.error}
      />
   );
}
