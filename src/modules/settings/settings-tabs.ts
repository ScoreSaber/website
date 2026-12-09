import { linkOptions } from '@tanstack/react-router';

export type SettingsTab = 'account' | 'connections' | 'perks' | 'developer';
export const SETTINGS_TABS: readonly SettingsTab[] = ['account', 'connections', 'perks', 'developer'];

export function buildSettingsLocation(tab: SettingsTab) {
   if (tab === 'account') return linkOptions({ to: '/settings/account' });
   if (tab === 'connections') return linkOptions({ to: '/settings/connections' });
   if (tab === 'developer') return linkOptions({ to: '/settings/developer' });

   return linkOptions({ to: '/settings/perks/replays' });
}
