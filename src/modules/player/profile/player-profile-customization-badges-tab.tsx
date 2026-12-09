'use client';

import { ImageIcon } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { CustomizationTab, MoveButtons, moveItem } from '@/modules/player/profile/player-profile-customization-parts';
import type { PlayerControllerGetPlayerResponse } from '@/shared/api/generated/ApiParams';
import { FadeInImage } from '@/shared/components/fade-in-image';

const BADGE_COMMENT_MAX_LENGTH = 256;

type PlayerBadge = PlayerControllerGetPlayerResponse['badges'][number];

export interface BadgeCustomizationItem {
   badge: PlayerBadge;
   comment: string;
}

export function createBadgeItems(badges: PlayerBadge[], badgeOrder: number[] | null, badgeComments: Record<string, string> | null) {
   return orderBadges(badges, badgeOrder).map((badge) => ({ badge, comment: badgeComments?.[badge.id] ?? '' }));
}

export function orderBadges(badges: PlayerBadge[], badgeOrder: number[] | null) {
   if (!badgeOrder) return badges;

   const badgesById = new Map(badges.map((badge) => [badge.id, badge]));
   return badgeOrder.map((badgeId) => badgesById.get(badgeId)).filter((badge) => badge !== undefined);
}

export function toBadgeComments(items: BadgeCustomizationItem[]) {
   const comments: Record<string, string> = {};
   for (const item of items) {
      const comment = item.comment.trim();
      if (comment) comments[item.badge.id] = comment;
   }
   return Object.keys(comments).length > 0 ? comments : null;
}

export function PlayerProfileCustomizationBadgesTab({
   badges,
   items,
   locked,
   patreonConnected,
   onChange
}: {
   badges: PlayerBadge[];
   items: BadgeCustomizationItem[];
   locked: boolean;
   patreonConnected: boolean;
   onChange: (items: BadgeCustomizationItem[]) => void;
}) {
   const t = useTranslations();

   return (
      <CustomizationTab
         locked={locked}
         patreonConnected={patreonConnected}
         lockTitle={t('player.customization.badges.lockTitle')}
         lockDescription={t('player.customization.badges.lockDescription')}
      >
         {badges.length === 0 ? (
            <div className="border-border/60 bg-muted/25 text-muted-foreground rounded-md border border-dashed px-3 py-8 text-center text-sm">
               {t('player.customization.badges.empty')}
            </div>
         ) : (
            <div className="flex flex-col gap-3">
               {badges.map((badge) => {
                  const index = items.findIndex((item) => item.badge.id === badge.id);
                  const selected = index !== -1;
                  const comment = selected ? items[index].comment : '';
                  const id = `profile-badge-${badge.id}`;

                  return (
                     <div key={badge.id} className="border-border/60 flex min-w-0 flex-col gap-2 border-b pb-3 last:border-b-0 last:pb-0">
                        <div className="flex min-w-0 items-center gap-2">
                           <Checkbox
                              id={id}
                              checked={selected}
                              disabled={locked}
                              onCheckedChange={(value) =>
                                 onChange(value === true ? [...items, { badge, comment: '' }] : items.filter((item) => item.badge.id !== badge.id))
                              }
                           />
                           <Label htmlFor={id} className="min-w-0 flex-1">
                              <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md">
                                 {badge.image ? (
                                    <FadeInImage src={badge.image} alt="" width={48} height={24} className="object-contain" unoptimized />
                                 ) : (
                                    <ImageIcon className="text-muted-foreground" aria-hidden />
                                 )}
                              </span>
                              <span className="min-w-0">
                                 <span className="block truncate">{badge.description}</span>
                                 {selected && (
                                    <span className="text-muted-foreground block text-xs">
                                       {t('player.customization.badges.position', { position: index + 1 })}
                                    </span>
                                 )}
                              </span>
                           </Label>
                           <MoveButtons
                              index={index}
                              count={items.length}
                              disabled={locked}
                              onMove={(direction) => onChange(moveItem(items, index, direction))}
                           />
                        </div>
                        {selected && (
                           <div className="flex min-w-0 flex-col gap-1.5 pl-6">
                              <Textarea
                                 value={comment}
                                 disabled={locked}
                                 size="sm"
                                 resize="none"
                                 rows={3}
                                 maxLength={BADGE_COMMENT_MAX_LENGTH}
                                 placeholder={t('player.customization.badges.commentPlaceholder')}
                                 aria-label={t('player.customization.badges.commentLabel', { badge: badge.description })}
                                 className="field-sizing-fixed min-h-20"
                                 onChange={(event) =>
                                    onChange(
                                       items.map((item) =>
                                          item.badge.id === badge.id
                                             ? { ...item, comment: event.target.value.slice(0, BADGE_COMMENT_MAX_LENGTH) }
                                             : item
                                       )
                                    )
                                 }
                              />
                              <p className="text-muted-foreground text-2xs text-right tabular-nums">
                                 {t('player.customization.badges.commentCount', { count: comment.length, max: BADGE_COMMENT_MAX_LENGTH })}
                              </p>
                           </div>
                        )}
                     </div>
                  );
               })}
            </div>
         )}
      </CustomizationTab>
   );
}
