import { linkOptions } from '@tanstack/react-router';

export type SettingsTab = 'account' | 'connections' | 'sabers' | 'blocked' | 'developer';
export const SETTINGS_TABS: readonly SettingsTab[] = ['account', 'connections', 'sabers', 'blocked', 'developer'];

export function buildSettingsLocation(tab: SettingsTab) {
   if (tab === 'account') return linkOptions({ to: '/settings/account' });
   if (tab === 'connections') return linkOptions({ to: '/settings/connections' });
   if (tab === 'sabers') return linkOptions({ to: '/settings/sabers' });
   if (tab === 'blocked') return linkOptions({ to: '/settings/blocked' });

   return linkOptions({ to: '/settings/developer' });
}
