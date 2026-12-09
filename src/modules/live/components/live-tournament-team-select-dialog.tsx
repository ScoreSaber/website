'use client';

import { useState } from 'react';

import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { LiveRowActions, LiveTableShell } from '@/modules/live/components/live-ui';
import type { LiveTournamentRosterControllerListTeamsItem } from '@/shared/api/generated/ApiParams';

export function LiveTournamentTeamSelectDialog({
   open,
   onOpenChangeAction,
   teams,
   title,
   onSelectAction,
   disabledTeamIds
}: {
   open: boolean;
   onOpenChangeAction: (open: boolean) => void;
   teams: LiveTournamentRosterControllerListTeamsItem[];
   title: string;
   onSelectAction: (team: LiveTournamentRosterControllerListTeamsItem) => void;
   disabledTeamIds: ReadonlySet<number>;
}) {
   const t = useTranslations('live');
   const tc = useTranslations('common');
   const [query, setQuery] = useState('');
   const needle = query.trim().toLowerCase();
   const filteredTeams = teams.filter((team) => team.name.toLowerCase().includes(needle));

   return (
      <Dialog
         open={open}
         onOpenChange={(nextOpen) => {
            onOpenChangeAction(nextOpen);
            if (!nextOpen) setQuery('');
         }}
      >
         <DialogContent size="flush" className="sm:max-w-md">
            <div className="flex h-full min-h-0 flex-col gap-4 p-6">
               <DialogHeader>
                  <DialogTitle>{title}</DialogTitle>
               </DialogHeader>
               <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('filterTeams')} />
               <LiveTableShell className="sm:max-h-96">
                  <Table>
                     <TableHeader>
                        <TableRow>
                           <TableHead>{t('team')}</TableHead>
                           <TableHead className="w-0 text-right">
                              <span className="sr-only">{tc('actions')}</span>
                           </TableHead>
                        </TableRow>
                     </TableHeader>
                     <TableBody>
                        {filteredTeams.length > 0 ? (
                           filteredTeams.map((team) => {
                              const disabled = disabledTeamIds.has(team.id);
                              return (
                                 <TableRow key={team.id} className="group/row">
                                    <TableCell variant="strong">{team.name}</TableCell>
                                    <TableCell className="text-right">
                                       <LiveRowActions>
                                          <Button type="button" variant="outline" size="sm" onClick={() => onSelectAction(team)} disabled={disabled}>
                                             {disabled ? t('added') : t('addTeam')}
                                          </Button>
                                       </LiveRowActions>
                                    </TableCell>
                                 </TableRow>
                              );
                           })
                        ) : (
                           <TableRow>
                              <TableCell colSpan={2} variant="empty">
                                 {t('noTeams')}
                              </TableCell>
                           </TableRow>
                        )}
                     </TableBody>
                  </Table>
               </LiveTableShell>
            </div>
         </DialogContent>
      </Dialog>
   );
}
