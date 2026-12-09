import { Result } from 'better-result';

import { readStorageValue } from '@/shared/result/storage';

export const consentStorageKey = 'scoresaber-cookie-consent';

export function hasAcknowledgedCookieNotice() {
   return [consentStorageKey, `${consentStorageKey}-notice`].some((key) => Result.unwrapOr(readStorageValue(key), null) !== null);
}
