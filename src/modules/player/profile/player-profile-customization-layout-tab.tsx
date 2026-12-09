'use client';

import { useTranslations } from 'use-intl';

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

import { METRIC_KEYS } from '@/modules/player/chart/chart-types';
import { CustomizationSection, CustomizationTab, MoveButtons, moveItem } from '@/modules/player/profile/player-profile-customization-parts';
import { pickInOrder, PROFILE_SECTION_IDS, REQUIRED_PROFILE_SECTION_IDS, type ProfileLayout } from '@/modules/player/profile/player-profile-layout';

export function PlayerProfileCustomizationLayoutTab({
   layout,
   locked,
   patreonConnected,
   onChange
}: {
   layout: ProfileLayout;
   locked: boolean;
   patreonConnected: boolean;
   onChange: (layout: ProfileLayout) => void;
}) {
   const t = useTranslations();
   const { statOrder, enabledStatIds, chartMetricIds, sectionOrder } = layout;
   const sectionLabels = {
      charts: t('player.customization.layout.sectionCharts'),
      bio: t('player.customization.layout.sectionBio'),
      pinnedScores: t('player.customization.layout.sectionPinnedScores'),
      scores: t('player.customization.layout.sectionScores')
   };
   const statLabels = {
      rankedPlays: t('player.rankedPlays'),
      rankedScore: t('player.rankedScore'),
      rankedAcc: t('player.rankedAcc'),
      plusOnePP: t('player.plusOnePP'),
      totalPlays: t('common.totalPlays'),
      totalScore: t('player.totalScore'),
      joined: t('player.joined'),
      replayViews: t('player.replayViews'),
      role: t('player.role')
   };
   const chartMetricLabels = {
      rank: t('player.chartMetricRankShort'),
      totalPP: t('common.pp'),
      averageAccuracy: t('player.chartMetricAccShort'),
      totalSubmittedPlays: t('player.chartMetricPlaysShort')
   };

   return (
      <CustomizationTab
         locked={locked}
         patreonConnected={patreonConnected}
         lockTitle={t('player.customization.layout.lockTitle')}
         lockDescription={t('player.customization.layout.lockDescription')}
      >
         <CustomizationSection
            title={t('player.customization.layout.sectionsTitle')}
            description={t('player.customization.layout.sectionsDescription')}
         >
            <OrderedOptions
               options={[...sectionOrder, ...PROFILE_SECTION_IDS.filter((id) => !sectionOrder.includes(id))]}
               selected={sectionOrder}
               moveWithin={sectionOrder}
               required={REQUIRED_PROFILE_SECTION_IDS}
               disabled={locked}
               getLabel={(id) => sectionLabels[id]}
               onToggle={(id, checked) =>
                  onChange({
                     ...layout,
                     sectionOrder: checked ? pickInOrder(PROFILE_SECTION_IDS, [...sectionOrder, id]) : sectionOrder.filter((item) => item !== id)
                  })
               }
               onMove={(id, direction) => onChange({ ...layout, sectionOrder: moveItem(sectionOrder, sectionOrder.indexOf(id), direction) })}
            />
         </CustomizationSection>

         <Separator />

         <CustomizationSection title={t('player.customization.layout.statsTitle')} description={t('player.customization.layout.statsDescription')}>
            <OrderedOptions
               options={statOrder}
               selected={enabledStatIds}
               moveWithin={statOrder}
               disabled={locked}
               getLabel={(id) => statLabels[id]}
               onToggle={(id, checked) =>
                  onChange({
                     ...layout,
                     enabledStatIds: checked ? pickInOrder(statOrder, [...enabledStatIds, id]) : enabledStatIds.filter((item) => item !== id)
                  })
               }
               onMove={(id, direction) => {
                  const nextStatOrder = moveItem(statOrder, statOrder.indexOf(id), direction);
                  onChange({ ...layout, statOrder: nextStatOrder, enabledStatIds: pickInOrder(nextStatOrder, enabledStatIds) });
               }}
            />
         </CustomizationSection>

         <Separator />

         <CustomizationSection
            title={t('player.customization.layout.chartMetricsTitle')}
            description={t('player.customization.layout.chartMetricsDescription')}
         >
            <div className="grid gap-2 sm:grid-cols-2">
               {METRIC_KEYS.map((metric) => (
                  <label key={metric} className="border-border/60 bg-card/40 flex min-w-0 items-center gap-2 rounded-md border p-3">
                     <Checkbox
                        checked={chartMetricIds.includes(metric)}
                        disabled={locked}
                        onCheckedChange={(value) =>
                           onChange({
                              ...layout,
                              chartMetricIds:
                                 value === true
                                    ? pickInOrder(METRIC_KEYS, [...chartMetricIds, metric])
                                    : chartMetricIds.filter((item) => item !== metric)
                           })
                        }
                     />
                     <span className="truncate text-sm font-medium">{chartMetricLabels[metric]}</span>
                  </label>
               ))}
            </div>
         </CustomizationSection>
      </CustomizationTab>
   );
}

function OrderedOptions<T extends string>({
   options,
   selected,
   moveWithin,
   required = [],
   disabled,
   getLabel,
   onToggle,
   onMove
}: {
   options: readonly T[];
   selected: readonly T[];
   moveWithin: readonly T[];
   required?: readonly T[];
   disabled: boolean;
   getLabel: (item: T) => string;
   onToggle: (item: T, checked: boolean) => void;
   onMove: (item: T, direction: -1 | 1) => void;
}) {
   const t = useTranslations();

   return (
      <div className="flex flex-col gap-2">
         {options.map((item) => {
            const position = selected.indexOf(item) + 1;
            const id = `profile-layout-${item}`;

            return (
               <div key={item} className="border-border/60 bg-card/40 flex min-w-0 items-center gap-2 rounded-md border p-3">
                  <Checkbox
                     id={id}
                     checked={position > 0}
                     disabled={disabled || required.includes(item)}
                     onCheckedChange={(value) => onToggle(item, value === true)}
                  />
                  <Label htmlFor={id} className="min-w-0 flex-1">
                     <span className="truncate">{getLabel(item)}</span>
                     {position > 0 && (
                        <span className="text-muted-foreground text-xs">{t('player.customization.layout.position', { position })}</span>
                     )}
                  </Label>
                  <MoveButtons
                     index={moveWithin.indexOf(item)}
                     count={moveWithin.length}
                     disabled={disabled}
                     onMove={(direction) => onMove(item, direction)}
                  />
               </div>
            );
         })}
      </div>
   );
}
