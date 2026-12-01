import { useSyncExternalStore } from 'react';

import { Result } from 'better-result';

import { readStorageValue, writeStorageValue } from '@/shared/result/storage';

const SNOW_STORAGE_KEY = 'snow';
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
   const handleStorage = (event: StorageEvent) => {
      if (event.key === SNOW_STORAGE_KEY) onChange();
   };

   listeners.add(onChange);
   window.addEventListener('storage', handleStorage);

   return () => {
      listeners.delete(onChange);
      window.removeEventListener('storage', handleStorage);
   };
}

function readSnowEnabled() {
   return Result.unwrapOr(readStorageValue(SNOW_STORAGE_KEY), null) !== 'off';
}

export function useSnowEnabled() {
   return useSyncExternalStore(subscribe, readSnowEnabled, () => false);
}

export function setSnowEnabled(enabled: boolean) {
   writeStorageValue(SNOW_STORAGE_KEY, enabled ? 'on' : 'off');
   for (const listener of listeners) listener();
}
