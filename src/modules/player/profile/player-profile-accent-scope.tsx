'use client';

import { useEffect, type ReactNode } from 'react';

import { withDefaultAccentForegrounds, type PlayerProfileCustomizationStyle } from '@/modules/player/profile/player-profile-accent';
import type { CssVariables } from '@/modules/player/shared/css-variables';

type StyleEntry = [name: string, value: string | null];

export function PlayerProfileAccentScope({ customization, children }: { customization: PlayerProfileCustomizationStyle; children: ReactNode }) {
   const { accentColor, accentForegroundColor, accentForegroundActiveColor } = withDefaultAccentForegrounds(customization);
   const accentVariables: CssVariables = {
      '--profile-accent': accentColor ?? undefined,
      '--profile-accent-foreground': accentForegroundColor ?? undefined,
      '--profile-accent-active-foreground': accentForegroundActiveColor ?? undefined
   };

   useEffect(() => {
      const root = document.documentElement.style;
      const apply = (entries: StyleEntry[]) => {
         for (const [name, value] of entries) {
            if (value) root.setProperty(name, value);
            else root.removeProperty(name);
         }
      };
      const next: StyleEntry[] = [
         ['--profile-accent', accentColor],
         ['--profile-accent-foreground', accentForegroundColor],
         ['--profile-accent-active-foreground', accentForegroundActiveColor]
      ];
      const previous = next.map(([name]): StyleEntry => [name, root.getPropertyValue(name)]);

      apply(next);
      return () => apply(previous);
   }, [accentColor, accentForegroundColor, accentForegroundActiveColor]);

   return (
      <div className="contents" style={accentVariables}>
         {children}
      </div>
   );
}
