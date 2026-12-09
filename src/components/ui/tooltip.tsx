'use client';

import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';

import { cn } from '@/shared/format/helpers';

function TooltipProvider({ delay = 300, ...props }: TooltipPrimitive.Provider.Props) {
   return <TooltipPrimitive.Provider data-slot="tooltip-provider" delay={delay} {...props} />;
}

function Tooltip({
   onOpenChange,
   suppressFocusOpen = false,
   ...props
}: TooltipPrimitive.Root.Props & {
   suppressFocusOpen?: boolean;
}) {
   return (
      <TooltipPrimitive.Root
         data-slot="tooltip"
         onOpenChange={(open, details) => {
            if (suppressFocusOpen && open && details.reason === 'trigger-focus') {
               details.cancel();
               return;
            }
            onOpenChange?.(open, details);
         }}
         {...props}
      />
   );
}

function TooltipTrigger({ ...props }: TooltipPrimitive.Trigger.Props) {
   return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

// arrow pokes 5px past the popup, so the trigger gap has to clear it
const ARROW_SIZE = 5;

function TooltipContent({
   className,
   align = 'center',
   alignOffset = 0,
   side = 'top',
   sideOffset = 0,
   collisionPadding,
   collisionAvoidance,
   children,
   ...props
}: TooltipPrimitive.Popup.Props &
   Pick<TooltipPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'collisionPadding' | 'collisionAvoidance'> & { sideOffset?: number }) {
   return (
      <TooltipPrimitive.Portal>
         <TooltipPrimitive.Positioner
            align={align}
            alignOffset={alignOffset}
            side={side}
            sideOffset={sideOffset + ARROW_SIZE}
            collisionPadding={collisionPadding}
            collisionAvoidance={collisionAvoidance}
            className="isolate z-50"
         >
            <TooltipPrimitive.Popup
               data-slot="tooltip-content"
               className={cn(
                  'bg-profile-accent text-profile-accent-active-foreground animate-in fade-in-0 zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 pointer-events-none z-50 w-fit origin-(--transform-origin) rounded-md px-3 py-1.5 text-xs text-balance',
                  className
               )}
               {...props}
            >
               {children}
               <TooltipPrimitive.Arrow className="bg-profile-accent z-50 size-2.5 rotate-45 rounded-xs data-[side=bottom]:-top-0.75 data-[side=left]:-right-0.75 data-[side=right]:-left-0.75 data-[side=top]:-bottom-0.75" />
            </TooltipPrimitive.Popup>
         </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
   );
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
