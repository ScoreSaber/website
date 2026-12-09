'use client';

import { PreviewCard as PreviewCardPrimitive } from '@base-ui/react/preview-card';

import { cn } from '@/shared/format/helpers';

function HoverCard({ ...props }: PreviewCardPrimitive.Root.Props) {
   return <PreviewCardPrimitive.Root data-slot="hover-card" {...props} />;
}

function HoverCardTrigger({ ...props }: PreviewCardPrimitive.Trigger.Props) {
   return <PreviewCardPrimitive.Trigger data-slot="hover-card-trigger" {...props} />;
}

function HoverCardContent({
   className,
   align = 'center',
   alignOffset = 0,
   side = 'bottom',
   sideOffset = 4,
   collisionPadding,
   collisionAvoidance,
   size = 'default',
   variant = 'default',
   ...props
}: PreviewCardPrimitive.Popup.Props &
   Pick<PreviewCardPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset' | 'collisionPadding' | 'collisionAvoidance'> & {
      size?: 'default' | 'flush';
      variant?: 'default' | 'frosted';
   }) {
   return (
      <PreviewCardPrimitive.Portal data-slot="hover-card-portal">
         <PreviewCardPrimitive.Positioner
            align={align}
            alignOffset={alignOffset}
            side={side}
            sideOffset={sideOffset}
            collisionPadding={collisionPadding}
            collisionAvoidance={collisionAvoidance}
            className="isolate z-50"
         >
            <PreviewCardPrimitive.Popup
               data-slot="hover-card-content"
               className={cn(
                  'bg-popover text-popover-foreground data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-50 w-64 origin-(--transform-origin) rounded-md border shadow-md outline-hidden',
                  size === 'flush' ? 'p-0' : 'p-4',
                  variant === 'frosted' && 'dark:bg-popover/80 dark:backdrop-blur-xl',
                  className
               )}
               {...props}
            />
         </PreviewCardPrimitive.Positioner>
      </PreviewCardPrimitive.Portal>
   );
}

export { HoverCard, HoverCardTrigger, HoverCardContent };
