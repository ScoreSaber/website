'use client';

import { useEffect, useRef, useState } from 'react';

import { Loader2 } from 'lucide-react';

import type { PlayerChartProps } from '@/modules/player/chart/player-chart';
import { dynamic } from '@/shared/components/dynamic';

const PlayerChart = dynamic(() => import('@/modules/player/chart/player-chart').then((mod) => mod.PlayerChart), {
   loading: () => <ChartSkeleton />
});

export function PlayerChartLazy(props: PlayerChartProps) {
   const containerRef = useRef<HTMLDivElement>(null);
   const [shouldLoad, setShouldLoad] = useState(false);

   useEffect(() => {
      if (shouldLoad) return;

      const container = containerRef.current;
      if (!container || !('IntersectionObserver' in window)) {
         setShouldLoad(true);
         return;
      }

      const observer = new IntersectionObserver(
         ([entry]) => {
            if (entry?.isIntersecting) {
               setShouldLoad(true);
               observer.disconnect();
            }
         },
         { rootMargin: '200px' }
      );

      observer.observe(container);

      return () => observer.disconnect();
   }, [shouldLoad]);

   return (
      <div ref={containerRef} className="min-h-100">
         {shouldLoad ? <PlayerChart {...props} /> : <ChartSkeleton />}
      </div>
   );
}

function ChartSkeleton() {
   return (
      <div className="flex min-h-100 items-center justify-center">
         <Loader2 className="text-muted-foreground/40 size-6 animate-spin" />
      </div>
   );
}
