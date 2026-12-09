'use client';

import { Fragment, useState } from 'react';

import { Loader2 } from 'lucide-react';
import type { IconType } from 'react-icons';
import { FaCalculator, FaCheckCircle, FaCog, FaExchangeAlt, FaGavel, FaHeart, FaStar, FaStream, FaTimesCircle } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuGroup,
   DropdownMenuItem,
   DropdownMenuLabel,
   DropdownMenuSeparator,
   DropdownMenuSub,
   DropdownMenuSubContent,
   DropdownMenuSubTrigger,
   DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select';

import { useActionMutation } from '@/hooks/use-action-mutation';
import type { MapLeaderboardTab } from '@/modules/maps/detail/map-leaderboard-view/map-leaderboard-view-types';
import { type LeaderboardAdminOperation, LeaderboardAdminOperations } from '@/modules/maps/operations/admin/leaderboard-admin-operations';
import { RankRequestApproveOperation } from '@/modules/maps/operations/admin/rank-request-approve-operation';
import {
   type RankRequestModerationOperation,
   RankRequestModerationOperations
} from '@/modules/maps/operations/nat/rank-request-moderation-operations';
import { RankRequestCreateOperation } from '@/modules/maps/operations/rt/rank-request-create-operation';
import { isActiveRankRequest } from '@/modules/rank-requests/lib/model';
import type { MapControllerGetMapByIdResponse } from '@/shared/api/generated/ApiParams';

type DialogId = 'rank' | 'approve-full' | RankRequestModerationOperation | LeaderboardAdminOperation;

interface DropdownOperationDescriptor<T extends DialogId> {
   id: T;
   visible: boolean;
   label: string;
   icon?: IconType;
   tone?: 'success';
   disabled?: boolean;
}

interface SelectOperationDescriptor<T extends DialogId> {
   id: T;
   label: string;
   icon: IconType;
   destructive?: boolean;
   separatorBefore?: boolean;
}

interface MapHeaderActionsProps {
   mapInfo: MapControllerGetMapByIdResponse;
   leaderboardId: number;
   isRanked: boolean;
   requestId?: number;
   canCreateRequest: boolean;
   canModerate: boolean;
   canApprove: boolean;
   canAdmin: boolean;
   activeTab: MapLeaderboardTab;
}

export function MapHeaderActions({
   mapInfo,
   leaderboardId,
   isRanked,
   requestId,
   canCreateRequest,
   canModerate,
   canApprove,
   canAdmin,
   activeTab
}: MapHeaderActionsProps) {
   const t = useTranslations();
   const [activeDialog, setActiveDialog] = useState<DialogId | null>(null);
   const [adminSelectKey, setAdminSelectKey] = useState(0);
   const action = useActionMutation();
   const pending = action.isPending;

   const showCreateButtons = canCreateRequest && mapInfo.rankRequest == null && !isRanked;
   const showRequestActions =
      activeTab === 'rank-request' && isActiveRankRequest(mapInfo.rankRequest) && requestId != null && (canModerate || canApprove);
   const hasSelectedRankRequestDifficulty =
      mapInfo.rankRequest?.difficulties.some((difficulty) => difficulty.leaderboard.id === leaderboardId) ?? false;
   const hasRankActions = showCreateButtons || showRequestActions;
   const showAdmin = canAdmin && activeTab === 'leaderboard';

   if (!hasRankActions && !showAdmin) return null;

   const rankRequestOperations: DropdownOperationDescriptor<'rank' | 'approve-full' | 'qualify-full' | 'replace'>[] = [
      { id: 'rank', visible: showCreateButtons, icon: FaStream, label: t('rankRequest.createRankRequest') },
      { id: 'approve-full', visible: showRequestActions && canApprove, icon: FaCheckCircle, label: t('rankRequest.approveMapset'), tone: 'success' },
      { id: 'qualify-full', visible: showRequestActions && canModerate, icon: FaStar, label: t('rankRequest.qualifyMapset') },
      { id: 'replace', visible: showRequestActions && canModerate, icon: FaExchangeAlt, label: t('rankRequest.replace') }
   ];
   const denyOperations: DropdownOperationDescriptor<'deny-full' | 'deny-selected'>[] = [
      { id: 'deny-full', visible: showRequestActions && canModerate, label: t('rankRequest.fullMapset') },
      {
         id: 'deny-selected',
         visible: showRequestActions && canModerate,
         label: t('rankRequest.selectedDifficulty'),
         disabled: !hasSelectedRankRequestDifficulty
      }
   ];
   const adminOperations: SelectOperationDescriptor<LeaderboardAdminOperation>[] = [
      { id: 'qualify-lb', icon: FaStar, label: t('leaderboard.qualify') },
      { id: 'love-lb', icon: FaHeart, label: t('leaderboard.love') },
      { id: 'rank-lb', icon: FaStream, label: t('leaderboard.rank'), separatorBefore: true },
      { id: 'set-pp', icon: FaCalculator, label: t('leaderboard.setStars') },
      { id: 'recalculate', icon: FaCalculator, label: t('leaderboard.recalculatePP'), separatorBefore: true },
      { id: 'unrank-lb', icon: FaTimesCircle, label: t('leaderboard.unrank'), destructive: true }
   ];

   const visibleRankRequestOperations = rankRequestOperations.filter((operation) => operation.visible);
   const visibleDenyOperations = denyOperations.filter((operation) => operation.visible);
   const activeModerationOperation: RankRequestModerationOperation | null =
      activeDialog === 'qualify-full' || activeDialog === 'deny-full' || activeDialog === 'deny-selected' || activeDialog === 'replace'
         ? activeDialog
         : null;
   const activeLeaderboardAdminOperation = adminOperations.find((operation) => operation.id === activeDialog)?.id ?? null;

   function handleAdminAction(value: string | null) {
      if (!value) return;
      setAdminSelectKey((prev) => prev + 1);
      const operation = adminOperations.find((item) => item.id === value);
      if (operation) setActiveDialog(operation.id);
   }

   function handleOpenChange(open: boolean) {
      if (!open) setActiveDialog(null);
   }

   return (
      <>
         <div className="flex items-center gap-1.5">
            {hasRankActions && (
               <DropdownMenu>
                  <DropdownMenuTrigger
                     render={<Button variant="outline" size="icon-sm" pill aria-label={t('common.rankRequestActions')} disabled={pending} />}
                  >
                     {pending ? <Loader2 className="size-3 animate-spin" /> : <FaGavel />}
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                     <DropdownMenuGroup>
                        <DropdownMenuLabel>{t('common.actions')}</DropdownMenuLabel>
                        {visibleRankRequestOperations
                           .filter((operation) => operation.id !== 'replace')
                           .map((operation) => (
                              <DropdownOperationItem key={operation.id} operation={operation} onSelectAction={setActiveDialog} />
                           ))}
                        {visibleDenyOperations.length > 0 && (
                           <DropdownMenuSub>
                              <DropdownMenuSubTrigger variant="destructive">
                                 <FaTimesCircle />
                                 {t('rankRequest.deny')}
                              </DropdownMenuSubTrigger>
                              <DropdownMenuSubContent>
                                 <DropdownMenuGroup>
                                    {visibleDenyOperations.map((operation) => (
                                       <DropdownOperationItem key={operation.id} operation={operation} onSelectAction={setActiveDialog} />
                                    ))}
                                 </DropdownMenuGroup>
                              </DropdownMenuSubContent>
                           </DropdownMenuSub>
                        )}
                        {visibleRankRequestOperations
                           .filter((operation) => operation.id === 'replace')
                           .map((operation) => (
                              <Fragment key={operation.id}>
                                 <DropdownMenuSeparator />
                                 <DropdownOperationItem operation={operation} onSelectAction={setActiveDialog} />
                              </Fragment>
                           ))}
                     </DropdownMenuGroup>
                  </DropdownMenuContent>
               </DropdownMenu>
            )}

            {showAdmin && (
               <Select
                  key={`admin-${adminSelectKey}`}
                  items={adminOperations.map((operation) => ({ value: operation.id, label: operation.label }))}
                  onValueChange={handleAdminAction}
               >
                  <SelectTrigger variant="icon" size="icon" aria-label={t('common.adminActions')} disabled={pending}>
                     <SelectValue placeholder={t('common.adminActions')} />
                     {pending ? <Loader2 className="size-3 animate-spin" /> : <FaCog className="size-3" />}
                  </SelectTrigger>
                  <SelectContent align="end" alignItemWithTrigger={false}>
                     <SelectGroup>
                        <SelectLabel>{t('leaderboard.admin')}</SelectLabel>
                        {adminOperations.map((operation) => (
                           <Fragment key={operation.id}>
                              {operation.separatorBefore && <SelectSeparator />}
                              <SelectOperationItem operation={operation} />
                           </Fragment>
                        ))}
                     </SelectGroup>
                  </SelectContent>
               </Select>
            )}
         </div>

         <RankRequestCreateOperation open={activeDialog === 'rank'} mapInfo={mapInfo} action={action} onOpenChangeAction={handleOpenChange} />

         <RankRequestModerationOperations
            activeOperation={activeModerationOperation}
            mapInfo={mapInfo}
            leaderboardId={leaderboardId}
            requestId={requestId}
            action={action}
            onOpenChangeAction={handleOpenChange}
         />

         <RankRequestApproveOperation
            open={activeDialog === 'approve-full'}
            requestId={requestId}
            action={action}
            onOpenChangeAction={handleOpenChange}
         />

         <LeaderboardAdminOperations
            activeOperation={activeLeaderboardAdminOperation}
            leaderboardId={leaderboardId}
            action={action}
            onOpenChangeAction={handleOpenChange}
         />
      </>
   );
}

function DropdownOperationItem<T extends DialogId>({
   operation,
   onSelectAction
}: {
   operation: DropdownOperationDescriptor<T>;
   onSelectAction: (id: T) => void;
}) {
   const Icon = operation.icon;

   return (
      <DropdownMenuItem disabled={operation.disabled} onClick={() => onSelectAction(operation.id)}>
         {operation.tone === 'success' ? (
            <span className="text-status-success flex items-center gap-2">
               {Icon && <Icon className="text-status-success" />}
               {operation.label}
            </span>
         ) : (
            <>
               {Icon && <Icon />}
               {operation.label}
            </>
         )}
      </DropdownMenuItem>
   );
}

function SelectOperationItem<T extends DialogId>({ operation }: { operation: SelectOperationDescriptor<T> }) {
   const Icon = operation.icon;

   return (
      <SelectItem value={operation.id} label={operation.label}>
         {operation.destructive ? (
            <span className="text-destructive flex items-center gap-2">
               <Icon className="text-destructive size-3" />
               {operation.label}
            </span>
         ) : (
            <>
               <Icon className="size-3" />
               {operation.label}
            </>
         )}
      </SelectItem>
   );
}
