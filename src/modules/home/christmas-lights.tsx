import { useId } from 'react';

import { cn } from '@/shared/format/helpers';

const TILE_WIDTH = 132;
const TILE_HEIGHT = 48;
const BULB_COLORS = ['fill-red-500', 'fill-green-500', 'fill-yellow-400'];
const BULBS = [
   { x: 26, y: 15 },
   { x: 66, y: 21 },
   { x: 106, y: 15 }
];

export function ChristmasLights() {
   return (
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-12 overflow-hidden" aria-hidden>
         <LightString colorOffset={0} className="home-lights-blink is-alternate" />
         <LightString colorOffset={1} className="home-lights-blink" />
      </div>
   );
}

function LightString({ colorOffset, className }: { colorOffset: number; className: string }) {
   const id = useId();
   const bulbs = BULBS.map((bulb, index) => ({ ...bulb, fill: BULB_COLORS[(index + colorOffset) % BULB_COLORS.length] }));

   return (
      <svg className={cn('absolute inset-0 size-full', className)}>
         <defs>
            <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
               <feGaussianBlur stdDeviation="3.5" />
            </filter>
            <pattern id={id} width={TILE_WIDTH} height={TILE_HEIGHT} patternUnits="userSpaceOnUse">
               <path d={`M0 6 Q${TILE_WIDTH / 2} 38 ${TILE_WIDTH} 6`} fill="none" strokeWidth="1.5" className="stroke-status-success/45" />
               <g filter={`url(#${id}-glow)`} opacity="0.75">
                  {bulbs.map((bulb) => (
                     <rect key={bulb.x} x={bulb.x - 5} y={bulb.y + 2} width={10} height={12} className={bulb.fill} />
                  ))}
               </g>
               <g className="[shape-rendering:crispEdges]">
                  {bulbs.map((bulb) => (
                     <g key={bulb.x}>
                        <rect x={bulb.x - 2} y={bulb.y} width={4} height={3} className="fill-muted-foreground" />
                        <rect x={bulb.x - 3} y={bulb.y + 3} width={6} height={7} className={bulb.fill} />
                        <rect x={bulb.x - 2} y={bulb.y + 10} width={4} height={2} className={bulb.fill} />
                        <rect x={bulb.x - 2} y={bulb.y + 4} width={2} height={2} className="fill-white/55" />
                     </g>
                  ))}
               </g>
            </pattern>
         </defs>
         <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
   );
}
