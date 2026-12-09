'use client';

import { useState, type ComponentType } from 'react';

import { Camera, ChartSpline, ChevronDown, History, Play, Trash2 } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { useAuth } from '@/modules/auth';
import { useDenyahMode } from '@/modules/player/denyah/denyah-mode-context';
import { Runaway } from '@/modules/player/denyah/runaway';
import { deleteScore } from '@/modules/scores/actions/admin';
import { ReplayDialog } from '@/modules/scores/replay-dialog';
import type {
   LeaderboardControllerGetLeaderboardScoresByIdDataItem,
   PlayerControllerGetPlayerScoresDataItem
} from '@/shared/api/generated/ApiParams';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';
import { cn } from '@/shared/format/helpers';
import Permissions from '@/shared/permissions';

type TooltipSide = 'top' | 'right' | 'bottom' | 'left';

interface ScoreCardActionsProps {
   score: PlayerControllerGetPlayerScoresDataItem['score'] | LeaderboardControllerGetLeaderboardScoresByIdDataItem;
   className?: string;
   historyExpanded?: boolean;
   onToggleHistoryAction?: () => void;
   detailsExpanded?: boolean;
   onToggleDetailsAction?: () => void;
   onShareAction?: () => void;
   mobileBottomRow?: boolean;
   bottomRowDesktopBreakpoint?: 'md' | 'lg';
   tooltipSide?: TooltipSide;
   replayTooltipSide?: TooltipSide;
   deleteContext?: { playerName?: string; mapName?: string };
   allowDelete?: boolean;
}

export function ScoreCardActions({
   score,
   className,
   historyExpanded,
   onToggleHistoryAction,
   detailsExpanded,
   onToggleDetailsAction,
   onShareAction,
   mobileBottomRow = false,
   bottomRowDesktopBreakpoint = 'lg',
   tooltipSide = 'top',
   replayTooltipSide,
   deleteContext,
   allowDelete = true
}: ScoreCardActionsProps) {
   const t = useTranslations();
   const { user } = useAuth();
   const denyahMode = useDenyahMode();
   const deleteAction = useActionMutation();
   const [deleteOpen, setDeleteOpen] = useState(false);

   const canDelete = allowDelete && !!user && Permissions.checkPermissionNumber(user.permissions, Permissions.security.ADMIN);
   const isMd = bottomRowDesktopBreakpoint === 'md';
   const touchTargetClass = mobileBottomRow
      ? isMd
         ? 'max-md:pointer-coarse:min-h-8 max-md:pointer-coarse:min-w-8'
         : 'max-lg:pointer-coarse:min-h-8 max-lg:pointer-coarse:min-w-8'
      : undefined;
   const bottomRowOffsetClass = isMd ? 'bottom-2 max-md:pointer-coarse:bottom-0' : 'bottom-2 max-lg:pointer-coarse:bottom-0';
   const bottomRowDesktopClass = isMd ? 'flex-row gap-3 md:flex-col md:gap-1.5' : 'flex-row gap-3 lg:flex-col lg:gap-1.5';
   const bottomRowDetailsClass = isMd ? 'gap-2 md:flex-col md:gap-1.5' : 'gap-2 lg:flex-col lg:gap-1.5';
   const shouldCenterSingleAction = !score.hasReplay && !onToggleHistoryAction && !onToggleDetailsAction && !canDelete;

   const replayButton = (
      <Runaway enabled={denyahMode} maxDodges={1}>
         {score.hasReplay ? (
            <ReplayDialog
               scoreId={score.id}
               tooltip={t('score.watchReplay')}
               tooltipSide={replayTooltipSide ?? tooltipSide}
               trigger={({ replayUrl, openReplayAction }) => (
                  <Button
                     variant="bare"
                     size="bare"
                     nativeButton={false}
                     className={touchTargetClass}
                     render={
                        <a
                           href={replayUrl}
                           target="_blank"
                           rel="noopener noreferrer"
                           onClick={openReplayAction}
                           aria-label={t('score.watchReplay')}
                        />
                     }
                  >
                     <Play className="size-3" />
                  </Button>
               )}
            />
         ) : (
            <Button type="button" variant="bare" size="bare" className={touchTargetClass} disabled aria-label={t('score.noReplayAvailable')}>
               <Play className="size-3" />
            </Button>
         )}
      </Runaway>
   );

   const detailsButton = (
      <Runaway enabled={denyahMode} maxDodges={1}>
         <ExpandActionButton
            icon={ChartSpline}
            expanded={detailsExpanded}
            onToggle={onToggleDetailsAction}
            tooltipLabel={detailsExpanded ? t('score.hideDetails') : t('score.scoreDetails')}
            ariaLabel={detailsExpanded ? t('score.hideDetails') : t('score.showDetails')}
            disabledLabel={t('score.noDetailsAvailable')}
            tooltipSide={tooltipSide}
            className={touchTargetClass}
         />
      </Runaway>
   );

   const historyButton = onToggleHistoryAction ? (
      <Runaway enabled={denyahMode} maxDodges={1}>
         <ExpandActionButton
            icon={History}
            expanded={historyExpanded}
            onToggle={score.hasHistory !== false ? onToggleHistoryAction : undefined}
            tooltipLabel={t('score.scoreHistory')}
            ariaLabel={historyExpanded ? t('score.hideHistory') : t('score.showHistory')}
            disabledLabel={t('score.noScoreHistory')}
            tooltipSide={tooltipSide}
            className={touchTargetClass}
         />
      </Runaway>
   ) : null;

   const shareButton = onShareAction ? (
      <Button
         type="button"
         variant="bare"
         size="bare"
         onClick={onShareAction}
         className={cn(touchTargetClass, isMd ? 'md:hidden' : 'lg:hidden')}
         aria-label={t('score.share.shareRow')}
      >
         <Camera className="size-3" />
      </Button>
   ) : null;

   const deleteButton = canDelete ? (
      <Tooltip>
         <TooltipTrigger
            render={
               <Button
                  type="button"
                  variant="bare"
                  size="bare"
                  onClick={() => setDeleteOpen(true)}
                  className={touchTargetClass}
                  aria-label={t('score.delete.action')}
               />
            }
         >
            <Trash2 className="hover:text-destructive size-3 transition-colors" />
         </TooltipTrigger>
         <TooltipContent side={tooltipSide}>
            <p>{t('score.delete.action')}</p>
         </TooltipContent>
      </Tooltip>
   ) : null;

   function confirmDelete() {
      deleteAction.run(
         () => deleteScore(score.id),
         t('score.delete.success'),
         t('score.delete.failed'),
         () => setDeleteOpen(false)
      );
   }

   return (
      <>
         <div
            className={cn(
               'absolute z-20 flex items-center',
               mobileBottomRow ? bottomRowDesktopClass : 'flex-col gap-1.5',
               mobileBottomRow
                  ? bottomRowOffsetClass
                  : shouldCenterSingleAction
                    ? 'top-1/2 right-2 -translate-y-1/2'
                    : 'top-1/2 right-3 -translate-y-1/2',
               className
            )}
         >
            {mobileBottomRow ? (
               <div className={cn('flex items-center', bottomRowDesktopClass)}>
                  {replayButton}
                  <div className={cn('flex', bottomRowDetailsClass)}>
                     {detailsButton}
                     {historyButton}
                  </div>
                  {shareButton}
                  {deleteButton}
               </div>
            ) : (
               <>
                  {replayButton}
                  {detailsButton}
                  {historyButton}
                  {deleteButton}
               </>
            )}
         </div>
         <ConfirmDialog
            open={deleteOpen}
            onOpenChangeAction={setDeleteOpen}
            title={t('score.delete.title')}
            description={t('score.delete.description', {
               player: deleteContext?.playerName ?? t('score.delete.unknownPlayer'),
               map: deleteContext?.mapName ?? t('score.delete.unknownMap')
            })}
            confirmLabel={t('score.delete.action')}
            variant="destructive"
            pending={deleteAction.isPending}
            onConfirmAction={confirmDelete}
         />
      </>
   );
}

interface ExpandActionButtonProps {
   icon: ComponentType<{ className?: string }>;
   expanded?: boolean;
   onToggle?: () => void;
   tooltipLabel: string;
   ariaLabel: string;
   disabledLabel: string;
   tooltipSide: TooltipSide;
   className?: string;
}

function ExpandActionButton({
   icon: Icon,
   expanded,
   onToggle,
   tooltipLabel,
   ariaLabel,
   disabledLabel,
   tooltipSide,
   className
}: ExpandActionButtonProps) {
   if (!onToggle) {
      return (
         <Button type="button" variant="bare" size="bare" className={className} disabled aria-label={disabledLabel}>
            <span className="inline-flex items-center gap-0.5">
               <Icon className="size-3" />
               <ChevronDown className="size-3" />
            </span>
         </Button>
      );
   }

   return (
      <Tooltip>
         <TooltipTrigger
            render={
               <Button
                  type="button"
                  variant="bare"
                  size="bare"
                  onClick={onToggle}
                  className={className}
                  aria-label={ariaLabel}
                  aria-expanded={expanded}
               />
            }
         >
            <span className={cn('inline-flex items-center gap-0.5', expanded && 'text-foreground')}>
               <Icon className="size-3" />
               <ChevronDown className={cn('size-3 transition-transform duration-200', expanded && 'rotate-180')} />
            </span>
         </TooltipTrigger>
         <TooltipContent side={tooltipSide}>
            <p>{tooltipLabel}</p>
         </TooltipContent>
      </Tooltip>
   );
}
