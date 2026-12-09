'use client';

import { useRef } from 'react';

import { ImageIcon, ImageUp, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import {
   DEFAULT_PROFILE_ACCENT_ACTIVE_FOREGROUND_COLOR,
   DEFAULT_PROFILE_ACCENT_COLOR,
   DEFAULT_PROFILE_ACCENT_FOREGROUND_COLOR,
   type PlayerProfileCustomizationStyle
} from '@/modules/player/profile/player-profile-accent';
import { PlayerProfileColorPicker } from '@/modules/player/profile/player-profile-color-picker';
import { CustomizationSection, CustomizationTab } from '@/modules/player/profile/player-profile-customization-parts';
import type { CssVariables } from '@/modules/player/shared/css-variables';
import { versionedImageUrl } from '@/modules/player/shared/player-avatar';
import { FadeInImage } from '@/shared/components/fade-in-image';
import { cn } from '@/shared/format/helpers';

const BACKGROUND_MAX_SIZE = 10 * 1024 * 1024;
const ACCENT_SWATCHES = [DEFAULT_PROFILE_ACCENT_COLOR, '#2dd4bf', '#fb7185', '#60a5fa', '#a3e635', '#f97316'];

export function PlayerProfileCustomizationStyleTab({
   value: style,
   canUseAccentStyle,
   canToggleSupporterNameColor,
   patreonConnected,
   backgroundFileName,
   savePending,
   onChange,
   onBackgroundFileChange,
   onResetBackground
}: {
   value: PlayerProfileCustomizationStyle;
   canUseAccentStyle: boolean;
   canToggleSupporterNameColor: boolean;
   patreonConnected: boolean;
   backgroundFileName: string | null;
   savePending: boolean;
   onChange: (style: PlayerProfileCustomizationStyle) => void;
   onBackgroundFileChange: (file: File) => void;
   onResetBackground: () => void;
}) {
   const t = useTranslations();
   const backgroundInputRef = useRef<HTMLInputElement>(null);
   const accentColor = style.accentColor ?? DEFAULT_PROFILE_ACCENT_COLOR;
   const colorPickers = [
      {
         id: 'profile-accent-color',
         label: t('player.customization.style.accentColor'),
         value: accentColor,
         onChange: (color: string) => onChange({ ...style, accentColor: color })
      },
      {
         id: 'profile-accent-foreground',
         label: t('player.customization.style.accentForeground'),
         value: style.accentForegroundColor ?? DEFAULT_PROFILE_ACCENT_FOREGROUND_COLOR,
         onChange: (color: string) => onChange({ ...style, accentColor, accentForegroundColor: color })
      },
      {
         id: 'profile-accent-active-foreground',
         label: t('player.customization.style.accentForegroundActive'),
         value: style.accentForegroundActiveColor ?? DEFAULT_PROFILE_ACCENT_ACTIVE_FOREGROUND_COLOR,
         onChange: (color: string) => onChange({ ...style, accentColor, accentForegroundActiveColor: color })
      }
   ];

   return (
      <CustomizationTab
         locked={!canUseAccentStyle}
         patreonConnected={patreonConnected}
         lockTitle={t('player.customization.style.accentLockTitle')}
         lockDescription={t('player.customization.style.accentLockDescription')}
         unlockedContent={
            canToggleSupporterNameColor && (
               <CustomizationSection
                  title={t('player.customization.style.nameColor')}
                  description={t('player.customization.style.nameColorDescription')}
               >
                  <div className="border-border/60 bg-card/40 flex items-center gap-3 rounded-md border p-3">
                     <Checkbox
                        id="profile-supporter-name-color"
                        checked={style.supporterNameColorEnabled}
                        onCheckedChange={(value) => onChange({ ...style, supporterNameColorEnabled: value === true })}
                     />
                     <Label htmlFor="profile-supporter-name-color" className="min-w-0">
                        {t('player.customization.style.supporterNameColor')}
                     </Label>
                  </div>
               </CustomizationSection>
            )
         }
      >
         <CustomizationSection
            title={t('player.customization.style.backgroundImage')}
            description={t('player.customization.style.backgroundDescription')}
         >
            <div className="flex min-w-0 items-center gap-3">
               <div className="bg-secondary/30 relative size-16 shrink-0 overflow-hidden rounded-md border">
                  {style.backgroundImage ? (
                     <FadeInImage src={versionedImageUrl(style.backgroundImage, style.backgroundImageVersion)} alt="" fill className="object-cover" />
                  ) : (
                     <div className="text-muted-foreground flex size-full items-center justify-center">
                        <ImageIcon aria-hidden />
                     </div>
                  )}
               </div>
               <div className="flex min-w-0 flex-1 flex-col gap-2">
                  {backgroundFileName && (
                     <p className="text-muted-foreground truncate text-xs" title={backgroundFileName}>
                        {t('player.customization.style.backgroundSelected', { name: backgroundFileName })}
                     </p>
                  )}
                  <Input
                     ref={backgroundInputRef}
                     id="profile-background-image"
                     type="file"
                     accept="image/*"
                     disabled={!canUseAccentStyle || savePending}
                     onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (!file) return;
                        if (file.size > BACKGROUND_MAX_SIZE) toast.error(t('player.customization.style.backgroundTooLarge'));
                        else onBackgroundFileChange(file);
                     }}
                     className="sr-only"
                  />
                  <div className="flex min-w-0 flex-wrap gap-2">
                     <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!canUseAccentStyle || savePending}
                        onClick={() => backgroundInputRef.current?.click()}
                        className="cursor-pointer"
                     >
                        <ImageUp data-icon="inline-start" />
                        {t('player.customization.style.backgroundUpload')}
                     </Button>
                     <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!canUseAccentStyle || savePending || !style.backgroundImage}
                        onClick={onResetBackground}
                        className="cursor-pointer"
                     >
                        <RotateCcw data-icon="inline-start" />
                        {t('player.customization.style.resetBackground')}
                     </Button>
                  </div>
               </div>
            </div>
         </CustomizationSection>

         <Separator />

         <CustomizationSection title={t('player.customization.style.accentColor')} description={t('player.customization.style.accentDescription')}>
            <div className="flex flex-wrap gap-2">
               {ACCENT_SWATCHES.map((color) => {
                  const swatchVariables: CssVariables = { '--swatch': color };
                  return (
                     <Tooltip key={color}>
                        <TooltipTrigger
                           render={
                              <button
                                 type="button"
                                 disabled={!canUseAccentStyle}
                                 className={cn(
                                    'border-border size-8 rounded-md border bg-(--swatch) shadow-xs disabled:cursor-default',
                                    accentColor === color && 'ring-ring ring-offset-background ring-2 ring-offset-2'
                                 )}
                                 style={swatchVariables}
                                 aria-label={t('player.customization.style.useAccent', { color })}
                                 onClick={() => onChange({ ...style, accentColor: color })}
                              />
                           }
                        />
                        <TooltipContent>{color}</TooltipContent>
                     </Tooltip>
                  );
               })}
            </div>
            <div className="flex min-w-0 flex-wrap items-end gap-3">
               {colorPickers.map((picker) => (
                  <div key={picker.id} className="flex min-w-0 flex-col gap-2">
                     <Label htmlFor={picker.id}>{picker.label}</Label>
                     <PlayerProfileColorPicker
                        id={picker.id}
                        value={picker.value}
                        disabled={!canUseAccentStyle}
                        label={picker.label}
                        inputLabel={t('player.customization.style.hexColorInput', { setting: picker.label })}
                        onChange={picker.onChange}
                     />
                  </div>
               ))}
               <Button
                  type="button"
                  variant="outline"
                  disabled={!canUseAccentStyle}
                  onClick={() => onChange({ ...style, accentColor: null, accentForegroundColor: null, accentForegroundActiveColor: null })}
                  className="cursor-pointer"
               >
                  <RotateCcw data-icon="inline-start" />
                  {t('player.customization.style.resetAccent')}
               </Button>
            </div>
         </CustomizationSection>
      </CustomizationTab>
   );
}
