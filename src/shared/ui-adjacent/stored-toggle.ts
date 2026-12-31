import { useSyncExternalStore } from 'react';

import { Result } from 'better-result';

import { readStorageValue, writeStorageValue } from '@/shared/result/storage';

export function createStoredToggle(key: string, defaultValue: boolean) {
   const listeners = new Set<() => void>();

   function subscribe(onChange: () => void) {
      const handleStorage = (event: StorageEvent) => {
         if (event.key === key) onChange();
      };

      listeners.add(onChange);
      window.addEventListener('storage', handleStorage);

      return () => {
         listeners.delete(onChange);
         window.removeEventListener('storage', handleStorage);
      };
   }

   function read() {
      const stored = Result.unwrapOr(readStorageValue(key), null);
      return stored === null ? defaultValue : stored === 'on';
   }

   return {
      useEnabled: () => useSyncExternalStore(subscribe, read, () => false),
      setEnabled: (enabled: boolean) => {
         writeStorageValue(key, enabled ? 'on' : 'off');
         for (const listener of listeners) listener();
      }
   };
}
