'use client';

import { Fragment, useState, type ReactNode } from 'react';

import type { IconType } from 'react-icons';
import { FaBan, FaCodeBranch, FaFlag, FaGlobe, FaIdBadge, FaLock, FaMedal, FaUndoAlt, FaUsersCog, FaUserCheck, FaUserSlash } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { useAuth } from '@/modules/auth';
import { PlayerAdminOperations, type PlayerAdminOperation } from '@/modules/player/operations/admin/player-admin-operations';
import type { AdminMergeTarget } from '@/modules/player/operations/admin/player-merge-dialog';
import { PlayerReportDialog } from '@/modules/player/operations/member/player-report-dialog';
import { useBlockedPlayers, usePlayerBlock } from '@/modules/player/operations/member/use-player-block';
import Permissions from '@/shared/permissions';

type PlayerOperation = PlayerAdminOperation | 'report';

export interface PlayerExtraAction {
   id: string;
   label: string;
   icon: ReactNode;
   onSelect: () => void;
}

export function PlayerActions({
   playerId,
   playerBanned,
   playerSilenced,
   playerPermissions,
   playerRole,
   mergeTarget,
   compact = false,
   extraActions = []
}: {
   playerId: string;
   playerBanned: boolean;
   playerSilenced: boolean;
   playerPermissions: number;
   playerRole: string | null;
   mergeTarget?: AdminMergeTarget;
   compact?: boolean;
   extraActions?: PlayerExtraAction[];
}) {
   const t = useTranslations();
   const { user } = useAuth();
   const [activeDialog, setActiveDialog] = useState<PlayerOperation | null>(null);
   const [selectKey, setSelectKey] = useState(0);
   const action = useActionMutation();
   const { data: blockedPlayers } = useBlockedPlayers();
   const { block, unblock } = usePlayerBlock();
   const isOwnProfile = user?.id === playerId;
   const userPerms = user?.permissions ?? 0;
   const isAdmin = Permissions.checkPermissionNumber(userPerms, Permissions.security.ADMIN);
   const canModerate = isAdmin && !isOwnProfile;

   const operations: { id: PlayerOperation; visible: boolean; icon: IconType; label: string }[] = [
      { id: 'unban', visible: canModerate && playerBanned, icon: FaUndoAlt, label: t('player.unbanPlayer') },
      { id: 'unsilence', visible: canModerate && playerSilenced, icon: FaUserCheck, label: t('player.releaseFromReview') },
      { id: 'report', visible: !!user && !isOwnProfile && !playerBanned, icon: FaFlag, label: t('player.reportProfile') },
      { id: 'ban', visible: canModerate && !playerBanned, icon: FaBan, label: t('player.banPlayer') },
      { id: 'badges', visible: isAdmin, icon: FaMedal, label: t('player.badges.manage') },
      { id: 'merge', visible: isAdmin && mergeTarget != null, icon: FaCodeBranch, label: t('player.merge.title') },
      { id: 'permissions', visible: isAdmin, icon: FaLock, label: t('player.managePermissions') },
      { id: 'role-text', visible: isAdmin, icon: FaIdBadge, label: t('player.setRoleText') },
      { id: 'admin-country', visible: isAdmin, icon: FaGlobe, label: t('player.setCountry') }
   ];
   const visibleOperations = operations.filter((operation) => operation.visible);
   const isBlocked = blockedPlayers?.some((player) => player.id === playerId) ?? false;
   const memberActions = [...extraActions];
   if (user && !isOwnProfile) {
      memberActions.push({
         id: 'block',
         label: t(isBlocked ? 'player.unblock' : 'player.block'),
         icon: <FaUserSlash data-icon="inline-start" />,
         onSelect: () => (isBlocked ? unblock(playerId) : block(playerId))
      });
   }

   if (visibleOperations.length === 0 && memberActions.length === 0) return null;

   function selectAction(value: string) {
      setSelectKey((key) => key + 1);
      const extraAction = memberActions.find((item) => item.id === value);
      if (extraAction) extraAction.onSelect();
      else setActiveDialog(visibleOperations.find((item) => item.id === value)?.id ?? null);
   }

   const closeDialog = (open: boolean) => !open && setActiveDialog(null);

   return (
      <>
         <div className="flex flex-col gap-1.5">
            <Select<string>
               key={selectKey}
               onValueChange={(value) => {
                  if (value) selectAction(value);
               }}
            >
               <SelectTrigger variant="icon" size="icon" aria-label={t('player.playerActions')} disabled={action.isPending}>
                  <SelectValue placeholder={t('player.playerActions')} />
                  <FaUsersCog data-icon className={compact ? 'size-2.5' : undefined} aria-hidden="true" />
               </SelectTrigger>
               <SelectContent align="end" alignItemWithTrigger={false}>
                  <SelectGroup>
                     <SelectLabel>{t('player.playerActions')}</SelectLabel>
                     {memberActions.map((extraAction) => (
                        <SelectItem key={extraAction.id} value={extraAction.id}>
                           {extraAction.icon}
                           {extraAction.label}
                        </SelectItem>
                     ))}
                     {memberActions.length > 0 && visibleOperations.length > 0 && <SelectSeparator />}
                     {visibleOperations.map(({ id, icon: Icon, label }, index) => (
                        <Fragment key={id}>
                           {id === 'admin-country' && index > 0 && <SelectSeparator />}
                           <SelectItem value={id}>
                              <Icon data-icon="inline-start" />
                              {label}
                           </SelectItem>
                        </Fragment>
                     ))}
                  </SelectGroup>
               </SelectContent>
            </Select>
         </div>

         <PlayerAdminOperations
            activeOperation={activeDialog === 'report' ? null : activeDialog}
            playerId={playerId}
            playerBanned={playerBanned}
            playerPermissions={playerPermissions}
            playerRole={playerRole}
            mergeTarget={mergeTarget}
            currentUserPermissions={userPerms}
            isOwnProfile={isOwnProfile}
            action={action}
            onOpenChangeAction={closeDialog}
         />
         <PlayerReportDialog open={activeDialog === 'report'} playerId={playerId} action={action} onOpenChangeAction={closeDialog} />
      </>
   );
}
