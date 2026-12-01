'use client';

import { useEffect, useRef, useState } from 'react';

import { Separator } from '@/components/ui/separator';

import { Image } from '@/shared/components/image';
import { cn } from '@/shared/format/helpers';
import { CHRISTMAS_THEME_ENABLED } from '@/shell/christmas';

const BLOCK = 2;
const DRIFT_BLOCKS = 5;
const DRIFT_HEIGHT = DRIFT_BLOCKS * BLOCK;
const ICICLE_HEIGHT = 7;
const HEIGHT = DRIFT_HEIGHT + 1 + ICICLE_HEIGHT;
const TAPER_COLUMNS = 14;

function buildDrift(width: number) {
   const count = Math.floor(width / BLOCK);
   const heights = Array.from({ length: count }, (_, column) => {
      const edge = Math.min(1, (column + 0.5) / TAPER_COLUMNS, (count - column - 0.5) / TAPER_COLUMNS);
      const taper = Math.sqrt(edge * (2 - edge));
      const lumps = 2.8 + 1.4 * Math.sin(column * 0.19) + 0.8 * Math.sin(column * 0.53 + 1.7);
      return Math.min(DRIFT_BLOCKS, Math.max(0, Math.round(lumps * taper))) * BLOCK;
   });

   return {
      drift: heights.map((height, column) => (height ? `M${column * BLOCK} ${DRIFT_HEIGHT - height}h${BLOCK}v${height}h-${BLOCK}z` : '')).join(''),
      icicles: heights
         .flatMap((height, column) =>
            height >= 3 * BLOCK && column % 7 === 3 ? [`M${column * BLOCK} ${DRIFT_HEIGHT + 1}h${BLOCK}v${2 + (column % 5)}h-${BLOCK}z`] : []
         )
         .join('')
   };
}

const spriteClass =
   'pointer-events-none absolute bottom-full drop-shadow-[0_0_1px_rgb(15_23_42/0.3)] [image-rendering:pixelated] dark:drop-shadow-none [@media(max-height:760px)]:hidden';

export function SidebarFooterSeparator({ withScene = false }: { withScene?: boolean }) {
   if (!CHRISTMAS_THEME_ENABLED) return <Separator />;

   return <SnowySeparator withScene={withScene} />;
}

function SnowySeparator({ withScene }: { withScene: boolean }) {
   const wrapperRef = useRef<HTMLDivElement>(null);
   const [width, setWidth] = useState(0);
   const { drift, icicles } = buildDrift(width);

   useEffect(() => {
      const wrapper = wrapperRef.current;
      if (!wrapper) return;

      const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
      observer.observe(wrapper);
      return () => observer.disconnect();
   }, []);

   return (
      <div ref={wrapperRef} className="relative">
         <Separator />
         {width > 0 && (
            <svg
               aria-hidden
               width={width}
               height={HEIGHT}
               className="pointer-events-none absolute left-0 [shape-rendering:crispEdges]"
               style={{ top: -DRIFT_HEIGHT }}
            >
               <path d={drift} className="fill-slate-200 dark:fill-slate-100" />
               <path d={icicles} className="fill-slate-300" />
            </svg>
         )}
         {withScene && (
            <>
               <Image src="/images/christmas-presents.png" alt="" width={69} height={40} className={cn(spriteClass, 'left-3')} />
               <Image src="/images/christmas-snowman.png" alt="" width={38} height={50} className={cn(spriteClass, 'right-4')} />
            </>
         )}
      </div>
   );
}
