import type { PlayerControllerGetPlayerResponse } from '@/shared/api/generated/ApiParams';

export const DEFAULT_PROFILE_ACCENT_COLOR = '#facc15';
export const DEFAULT_PROFILE_ACCENT_FOREGROUND_COLOR = '#422006';
export const DEFAULT_PROFILE_ACCENT_ACTIVE_FOREGROUND_COLOR = '#422006';

export type PlayerProfileCustomizationStyle = Pick<
   PlayerControllerGetPlayerResponse['profileCustomization'],
   | 'backgroundImage'
   | 'backgroundImageVersion'
   | 'accentColor'
   | 'accentForegroundColor'
   | 'accentForegroundActiveColor'
   | 'supporterNameColorEnabled'
>;

export function normalizeProfileStyle(style: PlayerProfileCustomizationStyle): PlayerProfileCustomizationStyle {
   const { accentColor } = style;

   return {
      backgroundImage: style.backgroundImage,
      backgroundImageVersion: style.backgroundImageVersion,
      accentColor,
      accentForegroundColor: accentColor ? style.accentForegroundColor : null,
      accentForegroundActiveColor: accentColor ? style.accentForegroundActiveColor : null,
      supporterNameColorEnabled: style.supporterNameColorEnabled
   };
}

export function withDefaultAccentForegrounds(style: PlayerProfileCustomizationStyle) {
   if (!style.accentColor) return style;

   return {
      ...style,
      accentForegroundColor: style.accentForegroundColor ?? DEFAULT_PROFILE_ACCENT_FOREGROUND_COLOR,
      accentForegroundActiveColor: style.accentForegroundActiveColor ?? DEFAULT_PROFILE_ACCENT_ACTIVE_FOREGROUND_COLOR
   };
}
