import { linkOptions } from '@tanstack/react-router';

export type SettingsTab = 'account' | 'connections' | 'developer';
export const SETTINGS_TABS: readonly SettingsTab[] = ['account', 'connections', 'developer'];

export function buildSettingsLocation(tab: SettingsTab) {
   if (tab === 'account') return linkOptions({ to: '/settings/account' });
   if (tab === 'connections') return linkOptions({ to: '/settings/connections' });

   return linkOptions({ to: '/settings/developer' });
}
