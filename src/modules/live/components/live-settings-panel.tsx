'use client';

import { useEffect, useState } from 'react';

import { Ban, Loader2, Save, Settings } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { DirtyNavigationBlocker } from '@/hooks/use-dirty-navigation-blocker';
import { upsertLiveSettings } from '@/modules/live/actions/admin';
import { FormField, LiveSection } from '@/modules/live/components/live-ui';
import type { LiveTournamentControllerUpsertSettingsPayload } from '@/shared/api/generated/Api';
import type {
   LiveTournamentControllerGetSettingsResponse,
   LiveTournamentControllerGetWorkflowOptionsResponse
} from '@/shared/api/generated/ApiParams';

type LiveTournamentStatus = NonNullable<LiveTournamentControllerUpsertSettingsPayload['status']>;
type LiveSettings = LiveTournamentControllerGetSettingsResponse;
type LiveSettingsPayload = LiveTournamentControllerUpsertSettingsPayload;

export function LiveSettingsPanel({
   tournamentId,
   settings,
   options
}: {
   tournamentId: string;
   settings: LiveSettings | null;
   options: LiveTournamentControllerGetWorkflowOptionsResponse;
}) {
   const t = useTranslations('live');
   const tc = useTranslations('common');
   const mutation = useActionMutation<LiveSettings>();
   const defaultStatus = options.tournamentStatuses[0] ?? 'DRAFT';
   const [saved, setSaved] = useState(() => toSettingsDraft(settings, tournamentId, defaultStatus));
   const [draft, setDraft] = useState(saved);
   const [deniedModsOpen, setDeniedModsOpen] = useState(false);
   const pending = mutation.isPending;
   const isDirty = draft.name !== saved.name || draft.status !== saved.status || draft.deniedModsText !== saved.deniedModsText;

   useEffect(() => {
      const next = toSettingsDraft(settings, tournamentId, defaultStatus);
      setSaved(next);
      setDraft(next);
   }, [defaultStatus, settings, tournamentId]);

   function saveSettings() {
      const payload: LiveSettingsPayload = {
         name: draft.name.trim() || tournamentId,
         status: draft.status,
         deniedMods: parseDeniedMods(draft.deniedModsText)
      };

      mutation.run(
         () => upsertLiveSettings(tournamentId, payload),
         t('settingsSaved'),
         t('settingsSaveFailed'),
         (result) => {
            const next = toSettingsDraft(result, tournamentId, defaultStatus);
            setSaved(next);
            setDraft(next);
            setDeniedModsOpen(false);
         }
      );
   }

   return (
      <>
         <LiveSection
            title={t('tournamentSettings')}
            icon={<Settings data-icon />}
            actions={
               <>
                  <Button type="button" variant="secondary" className="cursor-pointer" onClick={() => setDeniedModsOpen(true)} disabled={pending}>
                     <Ban data-icon="inline-start" />
                     {t('deniedMods')}
                  </Button>
                  <Button className="cursor-pointer" onClick={saveSettings} disabled={pending || !isDirty}>
                     {pending ? <Loader2 className="animate-spin" /> : <Save data-icon="inline-start" />}
                     {t('saveChanges')}
                  </Button>
               </>
            }
         >
            <div className="grid gap-3 md:grid-cols-2">
               <FormField id="live-name" label={t('name')}>
                  <Input
                     id="live-name"
                     value={draft.name}
                     onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                     disabled={pending}
                  />
               </FormField>
               <FormField id="live-status" label={t('status')}>
                  <Select
                     value={draft.status}
                     onValueChange={(value) => {
                        const status = options.tournamentStatuses.find((item) => item === value);
                        if (status) setDraft({ ...draft, status });
                     }}
                     disabled={pending}
                  >
                     <SelectTrigger id="live-status" className="cursor-pointer">
                        <SelectValue />
                     </SelectTrigger>
                     <SelectContent>
                        <SelectGroup>
                           {options.tournamentStatuses.map((item) => (
                              <SelectItem key={item} value={item}>
                                 {item}
                              </SelectItem>
                           ))}
                        </SelectGroup>
                     </SelectContent>
                  </Select>
               </FormField>
            </div>
         </LiveSection>
         <Dialog open={deniedModsOpen} onOpenChange={setDeniedModsOpen}>
            <DialogContent className="max-h-[calc(100dvh-2rem)] sm:max-w-xl">
               <DialogHeader>
                  <DialogTitle>{t('deniedMods')}</DialogTitle>
                  <DialogDescription>{t('deniedModsDescription')}</DialogDescription>
               </DialogHeader>
               <FormField id="live-denied-mods" label={t('deniedModsList')}>
                  <Textarea
                     id="live-denied-mods"
                     value={draft.deniedModsText}
                     onChange={(event) => setDraft({ ...draft, deniedModsText: event.target.value })}
                     placeholder={t('deniedModsPlaceholder')}
                     className="min-h-56"
                     font="mono"
                     size="sm"
                     disabled={pending}
                  />
               </FormField>
               <DialogFooter>
                  <Button type="button" variant="secondary" onClick={() => setDeniedModsOpen(false)} disabled={pending}>
                     {tc('cancel')}
                  </Button>
                  <Button type="button" onClick={saveSettings} disabled={pending || !isDirty}>
                     {pending ? <Loader2 className="animate-spin" /> : <Save data-icon="inline-start" />}
                     {t('saveChanges')}
                  </Button>
               </DialogFooter>
            </DialogContent>
         </Dialog>
         <DirtyNavigationBlocker
            isDirty={isDirty}
            title={t('unsavedChangesTitle')}
            description={t('unsavedChangesConfirm')}
            confirmLabel={t('leaveWithoutSaving')}
         />
      </>
   );
}

function toSettingsDraft(settings: LiveSettings | null, tournamentId: string, defaultStatus: LiveTournamentStatus) {
   return {
      name: settings?.name ?? tournamentId,
      status: settings?.status ?? defaultStatus,
      deniedModsText: (settings?.deniedMods ?? []).join('\n')
   };
}

function parseDeniedMods(value: string) {
   return [
      ...new Set(
         value
            .split(/\r?\n/g)
            .map((item) => item.trim().toLowerCase())
            .filter(Boolean)
      )
   ];
}
