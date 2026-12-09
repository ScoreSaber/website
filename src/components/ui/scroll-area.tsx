'use client';

import { ScrollArea as ScrollAreaPrimitive } from '@base-ui/react/scroll-area';

import { cn } from '@/shared/format/helpers';

function ScrollArea({ className, children, ...props }: ScrollAreaPrimitive.Root.Props) {
   return (
      <ScrollAreaPrimitive.Root data-slot="scroll-area" className={cn('relative', className)} {...props}>
         <ScrollAreaPrimitive.Viewport
            data-slot="scroll-area-viewport"
            className="focus-visible:ring-ring/50 rounded-inherit size-full transition-[color,box-shadow] outline-none focus-visible:ring-3 focus-visible:outline-1"
         >
            {children}
         </ScrollAreaPrimitive.Viewport>
         <ScrollBar />
         <ScrollAreaPrimitive.Corner />
      </ScrollAreaPrimitive.Root>
   );
}

function ScrollBar({ className, orientation = 'vertical', ...props }: ScrollAreaPrimitive.Scrollbar.Props) {
   return (
      <ScrollAreaPrimitive.Scrollbar
         data-slot="scroll-area-scrollbar"
         orientation={orientation}
         className={cn(
            'flex touch-none p-px opacity-0 transition-opacity delay-500 select-none data-hovering:opacity-100 data-hovering:delay-0 data-scrolling:opacity-100 data-scrolling:delay-0',
            orientation === 'vertical' && 'h-full w-2.5 border-l border-l-transparent',
            orientation === 'horizontal' && 'h-2.5 flex-col border-t border-t-transparent',
            className
         )}
         {...props}
      >
         <ScrollAreaPrimitive.Thumb data-slot="scroll-area-thumb" className="bg-border relative flex-1 rounded-full" />
      </ScrollAreaPrimitive.Scrollbar>
   );
}

export { ScrollArea, ScrollBar };
