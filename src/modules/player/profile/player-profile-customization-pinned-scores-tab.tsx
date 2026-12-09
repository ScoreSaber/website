'use client';

import { useTranslations } from 'use-intl';

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { CustomizationSection, CustomizationTab, MoveButtons, moveItem } from '@/modules/player/profile/player-profile-customization-parts';
import type { PlayerControllerGetPlayerScoresDataItem } from '@/shared/api/generated/ApiParams';
import { formatAccuracy, formatNumber, formatPP } from '@/shared/format/helpers';

const MAX_PINNED_SCORES = 6;
const PINNED_SCORE_COMMENT_MAX_LENGTH = 512;

export interface PinnedScoreDraftItem {
   score: PlayerControllerGetPlayerScoresDataItem;
   comment: string;
}

export function pinScore(items: PinnedScoreDraftItem[], score: PlayerControllerGetPlayerScoresDataItem) {
   if (items.some((item) => item.score.score.id === score.score.id) || items.length >= MAX_PINNED_SCORES) return items;
   return [...items, { score, comment: '' }];
}

export function PlayerProfileCustomizationPinnedScoresTab({
   items,
   locked,
   patreonConnected,
   onChange
}: {
   items: PinnedScoreDraftItem[];
   locked: boolean;
   patreonConnected: boolean;
   onChange: (items: PinnedScoreDraftItem[]) => void;
}) {
   const t = useTranslations();

   return (
      <CustomizationTab
         locked={locked}
         patreonConnected={patreonConnected}
         lockTitle={t('player.customization.pinnedScores.lockTitle')}
         lockDescription={t('player.customization.pinnedScores.lockDescription')}
      >
         <CustomizationSection
            title={t('player.customization.pinnedScores.selected')}
            description={t('player.customization.pinnedScores.selectedCount', { count: items.length, max: MAX_PINNED_SCORES })}
         >
            {items.length > 0 ? (
               <div className="flex flex-col">
                  {items.map((item, index) => {
                     const { score, leaderboard } = item.score;
                     const id = `pinned-score-${score.id}`;

                     return (
                        <div key={score.id} className="border-border/60 flex flex-col gap-2 border-b py-3 first:pt-0 last:border-b-0">
                           <div className="flex items-start gap-2">
                              <Checkbox
                                 id={id}
                                 checked
                                 onCheckedChange={() => onChange(items.filter((other) => other.score.score.id !== score.id))}
                                 className="mt-1"
                              />
                              <Label htmlFor={id} className="min-w-0 flex-1">
                                 <span className="block min-w-0">
                                    <span className="block truncate">{leaderboard.map.songName}</span>
                                    <span className="text-muted-foreground block truncate text-xs">
                                       #{formatNumber(score.rank)} / {formatAccuracy(score.accuracy * 100)} / {formatPP(score.pp)}pp
                                    </span>
                                 </span>
                              </Label>
                              <MoveButtons index={index} count={items.length} onMove={(direction) => onChange(moveItem(items, index, direction))} />
                           </div>
                           <Textarea
                              value={item.comment}
                              resize="none"
                              maxLength={PINNED_SCORE_COMMENT_MAX_LENGTH}
                              placeholder={t('player.customization.pinnedScores.commentPlaceholder')}
                              aria-label={t('player.customization.pinnedScores.commentLabel', { score: leaderboard.map.songName })}
                              onChange={(event) =>
                                 onChange(
                                    items.map((other) => (other.score.score.id === score.id ? { ...other, comment: event.target.value } : other))
                                 )
                              }
                           />
                           <p className="text-muted-foreground text-2xs text-right tabular-nums">
                              {t('player.customization.pinnedScores.commentCount', {
                                 count: item.comment.length,
                                 max: PINNED_SCORE_COMMENT_MAX_LENGTH
                              })}
                           </p>
                        </div>
                     );
                  })}
               </div>
            ) : (
               <p className="text-muted-foreground rounded-md border border-dashed p-4 text-center text-sm">
                  {t('player.customization.pinnedScores.emptySelected')}
               </p>
            )}
         </CustomizationSection>
      </CustomizationTab>
   );
}
