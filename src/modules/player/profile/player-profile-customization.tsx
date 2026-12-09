'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { Loader2, Pin, Save, Settings2 } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { useAuth } from '@/modules/auth';
import {
   resetProfileBackground,
   updatePinnedScores,
   updateProfileCustomization,
   uploadProfileBackground
} from '@/modules/player/actions/user/profile-customization';
import type { PlayerExtraAction } from '@/modules/player/operations/player-actions';
import {
   normalizeProfileStyle,
   withDefaultAccentForegrounds,
   type PlayerProfileCustomizationStyle
} from '@/modules/player/profile/player-profile-accent';
import { PlayerProfileCustomizationAccountTab } from '@/modules/player/profile/player-profile-customization-account-tab';
import {
   createBadgeItems,
   PlayerProfileCustomizationBadgesTab,
   toBadgeComments,
   type BadgeCustomizationItem
} from '@/modules/player/profile/player-profile-customization-badges-tab';
import { PlayerProfileCustomizationLayoutTab } from '@/modules/player/profile/player-profile-customization-layout-tab';
import {
   pinScore,
   PlayerProfileCustomizationPinnedScoresTab,
   type PinnedScoreDraftItem
} from '@/modules/player/profile/player-profile-customization-pinned-scores-tab';
import { PlayerProfileCustomizationStyleTab } from '@/modules/player/profile/player-profile-customization-style-tab';
import { normalizeProfileLayout, type ProfileLayout } from '@/modules/player/profile/player-profile-layout';
import type { PlayerControllerGetPlayerResponse, PlayerControllerGetPlayerScoresDataItem } from '@/shared/api/generated/ApiParams';
import { cn } from '@/shared/format/helpers';
import Permissions from '@/shared/permissions';
import type { ActionResult } from '@/shared/result/action';

type CustomizationTab = 'account' | 'style' | 'layout' | 'pinned-scores' | 'badges';

interface CustomizationState {
   style: PlayerProfileCustomizationStyle;
   pinnedItems: PinnedScoreDraftItem[];
   badgeItems: BadgeCustomizationItem[];
   layout: ProfileLayout;
}

interface CustomizationDraft extends CustomizationState {
   background: { file: File; previewUrl: string } | null;
}

type CustomizationChanges = Record<'style' | 'pinned' | 'badges' | 'layout', boolean>;

export type PlayerProfileCustomizationView = ReturnType<typeof toView>;

export function PlayerProfileCustomization({
   player,
   patreonConnected,
   children
}: {
   player: PlayerControllerGetPlayerResponse;
   patreonConnected: boolean;
   children: (props: {
      extraActions: PlayerExtraAction[];
      profileCustomization: PlayerProfileCustomizationView;
      renderScoreAction: (score: PlayerControllerGetPlayerScoresDataItem) => ReactNode;
   }) => ReactNode;
}) {
   const t = useTranslations();
   const { user } = useAuth();
   const userPerms = user?.permissions ?? 0;
   const isPPFarmer = Permissions.isPPFarmer(userPerms);
   const canToggleSupporterNameColor =
      Permissions.isSupporter(userPerms) && !Permissions.checkPermissionNumber(userPerms, Permissions.groups.ALL_STAFF);
   const canUseStyle = isPPFarmer || canToggleSupporterNameColor;
   const initial = useMemo(() => createState(player), [player]);
   const [syncedInitial, setSyncedInitial] = useState(initial);
   const [saved, setSaved] = useState(initial);
   const [draft, setDraft] = useState<CustomizationDraft | null>(null);
   const [activeTab, setActiveTab] = useState<CustomizationTab>('account');
   const mutation = useActionMutation<CustomizationState>();
   const backgroundPreviewUrl = draft?.background?.previewUrl;

   if (initial !== syncedInitial) {
      setSyncedInitial(initial);
      setSaved(initial);
      setDraft((current) => current && { ...initial, background: null });
   }

   useEffect(() => {
      if (backgroundPreviewUrl) return () => URL.revokeObjectURL(backgroundPreviewUrl);
   }, [backgroundPreviewUrl]);

   if (user?.id !== player.id || player.banned) {
      return children({ extraActions: [], profileCustomization: toView(initial), renderScoreAction: () => null });
   }

   const current = draft ?? saved;
   const changes: CustomizationChanges | null = draft && {
      style: changed(draft, saved, (state) => state.style),
      pinned: changed(draft, saved, (state) => toPinnedPayload(state.pinnedItems)),
      badges: changed(draft, saved, (state) => state.badgeItems.map((item) => [item.badge.id, item.comment.trim()])),
      layout: changed(draft, saved, (state) => state.layout)
   };
   const dirty = changes !== null && Object.values(changes).some(Boolean);
   const saveable = changes !== null && ((changes.style && canUseStyle) || (isPPFarmer && (changes.pinned || changes.badges || changes.layout)));

   function openDraft(tab: CustomizationTab, pinnedItems = saved.pinnedItems) {
      setDraft({ ...saved, pinnedItems, background: null });
      setActiveTab(tab);
   }

   function updateDraft(update: (draft: CustomizationDraft) => Partial<CustomizationDraft>) {
      setDraft((current) => current && { ...current, ...update(current) });
   }

   async function save(draft: CustomizationDraft, changes: CustomizationChanges): Promise<ActionResult<CustomizationState>> {
      const stored = player.profileCustomization;
      const accentStyle = withDefaultAccentForegrounds(isPPFarmer ? draft.style : saved.style);
      let next: CustomizationState = { ...saved, pinnedItems: isPPFarmer ? draft.pinnedItems : saved.pinnedItems };

      if ((changes.style && canUseStyle) || (isPPFarmer && (changes.badges || changes.layout))) {
         const result = await updateProfileCustomization({
            accentColor: accentStyle.accentColor,
            accentForegroundColor: accentStyle.accentForegroundColor,
            accentForegroundActiveColor: accentStyle.accentForegroundActiveColor,
            supporterNameColorEnabled: canToggleSupporterNameColor ? draft.style.supporterNameColorEnabled : true,
            badgeOrder: isPPFarmer ? draft.badgeItems.map((item) => item.badge.id) : stored.badgeOrder,
            badgeComments: isPPFarmer ? toBadgeComments(draft.badgeItems) : stored.badgeComments,
            ...(isPPFarmer
               ? draft.layout
               : {
                    statOrder: stored.statOrder,
                    enabledStatIds: stored.enabledStatIds,
                    chartMetricIds: stored.chartMetricIds,
                    sectionOrder: stored.sectionOrder
                 })
         });
         if (!result.ok) return { ok: false, error: result.error };

         next = {
            ...next,
            style: withSavedStyle(result.value, accentStyle),
            badgeItems: createBadgeItems(player.badges, result.value.badgeOrder, result.value.badgeComments),
            layout: normalizeProfileLayout(result.value)
         };
      }

      const { background } = draft;
      const backgroundRemoved = draft.style.backgroundImage === null && saved.style.backgroundImage !== null;
      if (changes.style && isPPFarmer && (background || backgroundRemoved)) {
         const result = background ? await uploadProfileBackground(toBackgroundFormData(background.file)) : await resetProfileBackground();
         if (!result.ok) return { ok: false, error: result.error };

         next = { ...next, style: withSavedStyle(result.value, next.style) };
      }

      if (changes.pinned && isPPFarmer) {
         const result = await updatePinnedScores({ pinnedScores: toPinnedPayload(draft.pinnedItems) });
         if (!result.ok) return { ok: false, error: result.error };
      }

      return { ok: true, value: next };
   }

   function saveDraft() {
      if (!draft || !changes) return;

      mutation.run(
         () => save(draft, changes),
         t('player.customization.saved'),
         t('player.customization.saveFailed'),
         (next) => {
            setSaved(next);
            setDraft(null);
         }
      );
   }

   const tabs: { value: CustomizationTab; label: string; body: ReactNode }[] = [
      { value: 'account', label: t('player.customization.tabs.account'), body: <PlayerProfileCustomizationAccountTab /> },
      {
         value: 'style',
         label: t('player.customization.tabs.style'),
         body: (
            <PlayerProfileCustomizationStyleTab
               value={current.style}
               canUseAccentStyle={isPPFarmer}
               canToggleSupporterNameColor={canToggleSupporterNameColor}
               patreonConnected={patreonConnected}
               backgroundFileName={draft?.background?.file.name ?? null}
               savePending={mutation.isPending}
               onChange={(style) => updateDraft(() => ({ style }))}
               onBackgroundFileChange={(file) => {
                  const previewUrl = URL.createObjectURL(file);
                  updateDraft(({ style }) => ({
                     background: { file, previewUrl },
                     style: { ...style, backgroundImage: previewUrl, backgroundImageVersion: null }
                  }));
               }}
               onResetBackground={() =>
                  updateDraft(({ style }) => ({ background: null, style: { ...style, backgroundImage: null, backgroundImageVersion: null } }))
               }
            />
         )
      },
      {
         value: 'layout',
         label: t('player.customization.tabs.layout'),
         body: (
            <PlayerProfileCustomizationLayoutTab
               layout={current.layout}
               locked={!isPPFarmer}
               patreonConnected={patreonConnected}
               onChange={(layout) => updateDraft(() => ({ layout }))}
            />
         )
      },
      {
         value: 'pinned-scores',
         label: t('player.customization.tabs.pinnedScores'),
         body: (
            <PlayerProfileCustomizationPinnedScoresTab
               items={current.pinnedItems}
               locked={!isPPFarmer}
               patreonConnected={patreonConnected}
               onChange={(pinnedItems) => updateDraft(() => ({ pinnedItems }))}
            />
         )
      },
      {
         value: 'badges',
         label: t('player.customization.tabs.badges'),
         body: (
            <PlayerProfileCustomizationBadgesTab
               badges={player.badges}
               items={current.badgeItems}
               locked={!isPPFarmer}
               patreonConnected={patreonConnected}
               onChange={(badgeItems) => updateDraft(() => ({ badgeItems }))}
            />
         )
      }
   ];
   const pinnedScoreIds = new Set(saved.pinnedItems.map((item) => item.score.score.id));

   return (
      <>
         <Sheet open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
            <SheetContent className="w-[92vw] overflow-hidden sm:max-w-lg">
               <div className="flex min-h-0 flex-1 flex-col">
                  <div className="flex shrink-0 flex-col gap-1.5 px-5 pt-5">
                     <SheetTitle>{t('player.customization.title')}</SheetTitle>
                     <SheetDescription>{t('player.customization.description')}</SheetDescription>
                  </div>
                  <Tabs
                     value={activeTab}
                     onValueChange={(value) => setActiveTab(tabs.find((tab) => tab.value === value)?.value ?? activeTab)}
                     className="min-h-0 flex-1"
                  >
                     <div className="shrink-0 px-5 pt-4">
                        <TabsList variant="compact-pill" className="justify-start overflow-x-auto">
                           {tabs.map((tab) => (
                              <TabsTrigger key={tab.value} value={tab.value}>
                                 <span className="px-1">{tab.label}</span>
                              </TabsTrigger>
                           ))}
                        </TabsList>
                     </div>
                     {tabs.map((tab) => (
                        <TabsContent key={tab.value} value={tab.value} className="flex min-h-0 flex-col data-hidden:hidden">
                           {tab.body}
                        </TabsContent>
                     ))}
                  </Tabs>
                  <div className="border-border/60 flex shrink-0 flex-col gap-2 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                     <p className={cn('text-xs', dirty ? 'text-foreground' : 'text-muted-foreground')}>
                        {dirty ? t('player.customization.unsaved') : t('player.customization.noChanges')}
                     </p>
                     <Button type="button" disabled={!saveable || mutation.isPending} onClick={saveDraft} className="cursor-pointer sm:min-w-24">
                        {mutation.isPending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <Save data-icon="inline-start" />}
                        {t('common.save')}
                     </Button>
                  </div>
               </div>
            </SheetContent>
         </Sheet>
         {children({
            extraActions: [
               {
                  id: 'profile-customization',
                  label: t('player.customization.open'),
                  icon: <Settings2 data-icon="inline-start" />,
                  onSelect: () => openDraft('account')
               }
            ],
            profileCustomization: toView(current),
            renderScoreAction: (score) => (
               <PinnedScoreButton
                  selected={pinnedScoreIds.has(score.score.id)}
                  onClick={() => openDraft('pinned-scores', pinScore(saved.pinnedItems, score))}
               />
            )
         })}
      </>
   );
}

function PinnedScoreButton({ selected, onClick }: { selected: boolean; onClick: () => void }) {
   const t = useTranslations();
   const label = selected ? t('player.customization.pinnedScores.editPinnedScore') : t('player.customization.pinnedScores.pinScore');

   return (
      <Tooltip>
         <TooltipTrigger
            render={
               <button
                  type="button"
                  className="group border-border/70 text-muted-foreground/70 focus-visible:ring-ring/50 pointer-events-auto absolute -top-3 -left-3 z-30 size-9 overflow-hidden rounded-full border outline-none focus-visible:ring-3"
                  aria-label={label}
                  onClick={onClick}
               />
            }
         >
            <Pin
               className={cn(
                  'group-hover:text-profile-accent group-focus:text-profile-accent absolute right-2 bottom-2 size-2.5 -rotate-42 transition-colors',
                  selected && 'text-profile-accent fill-current'
               )}
            />
         </TooltipTrigger>
         <TooltipContent side="right" align="start">
            <p>{label}</p>
         </TooltipContent>
      </Tooltip>
   );
}

function createState(player: PlayerControllerGetPlayerResponse): CustomizationState {
   const stored = player.profileCustomization;

   return {
      style: normalizeProfileStyle(stored),
      pinnedItems: player.pinnedScores,
      badgeItems: createBadgeItems(player.badges, stored.badgeOrder, stored.badgeComments),
      layout: normalizeProfileLayout(stored)
   };
}

function toView({ style, badgeItems, layout }: CustomizationState) {
   return { ...style, badgeOrder: badgeItems.map((item) => item.badge.id), badgeComments: toBadgeComments(badgeItems), ...layout };
}

function toPinnedPayload(items: PinnedScoreDraftItem[]) {
   return items.map((item) => ({ scoreId: item.score.score.id, comment: item.comment.trim() }));
}

function toBackgroundFormData(file: File) {
   const formData = new FormData();
   formData.set('backgroundImage', file);
   return formData;
}

function changed(draft: CustomizationState, saved: CustomizationState, pick: (state: CustomizationState) => object) {
   return JSON.stringify(pick(draft)) !== JSON.stringify(pick(saved));
}

function withSavedStyle(response: PlayerProfileCustomizationStyle, fallback: PlayerProfileCustomizationStyle) {
   const style = normalizeProfileStyle(response);
   if (!style.accentColor) return style;

   const previous = fallback.accentColor === style.accentColor ? withDefaultAccentForegrounds(fallback) : null;
   return withDefaultAccentForegrounds({
      ...style,
      accentForegroundColor: style.accentForegroundColor ?? previous?.accentForegroundColor ?? null,
      accentForegroundActiveColor: style.accentForegroundActiveColor ?? previous?.accentForegroundActiveColor ?? null
   });
}
