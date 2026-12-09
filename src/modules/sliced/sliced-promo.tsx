'use client';

import { useState, useSyncExternalStore } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useLocation } from '@tanstack/react-router';
import { Result } from 'better-result';

import { useAuth } from '@/modules/auth';
import { getSlicedPromo } from '@/modules/sliced/actions/sliced';
import { dynamic } from '@/shared/components/dynamic';
import { hasAcknowledgedCookieNotice } from '@/shared/privacy/consent-storage';
import { readStorageValue, writeStorageValue } from '@/shared/result/storage';

const SlicedPromoCard = dynamic(() => import('@/modules/sliced/sliced-promo-card').then((mod) => mod.SlicedPromoCard));
const DISMISSED_STORAGE_KEY = 'scoresaber-sliced-promo-dismissed';
const noSubscription = () => () => {};
const stored = (key: string) => Result.unwrapOr(readStorageValue(key), null);

export function SlicedPromo() {
   const { user } = useAuth();
   const pathname = useLocation({ select: (location) => location.pathname });
   const cookieNoticeGone = useSyncExternalStore(
      noSubscription,
      () => pathname === '/' || hasAcknowledgedCookieNotice(),
      () => false
   );
   const dismissedYear = useSyncExternalStore(
      noSubscription,
      () => stored(DISMISSED_STORAGE_KEY),
      () => null
   );
   const [closedYear, setClosedYear] = useState<number | null>(null);
   const hidden = pathname.startsWith('/sliced') || pathname === '/login';
   const { data: promo } = useQuery({
      queryKey: ['sliced-promo', user?.id ?? null],
      queryFn: () => getSlicedPromo(),
      staleTime: Infinity,
      enabled: cookieNoticeGone && !hidden
   });

   if (!cookieNoticeGone || hidden || !promo || closedYear === promo.year || dismissedYear === String(promo.year)) return null;

   const dismiss = () => {
      setClosedYear(promo.year);
      writeStorageValue(DISMISSED_STORAGE_KEY, String(promo.year));
   };
   return <SlicedPromoCard year={promo.year} slug={promo.slug} onDismiss={dismiss} />;
}
