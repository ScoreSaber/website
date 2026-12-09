'use client';

import { Select as SelectPrimitive } from '@base-ui/react/select';
import { cva, type VariantProps } from 'class-variance-authority';
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from 'lucide-react';

import { cn } from '@/shared/format/helpers';

const Select = SelectPrimitive.Root;

function SelectGroup({ ...props }: SelectPrimitive.Group.Props) {
   return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

function SelectValue({ ...props }: SelectPrimitive.Value.Props) {
   return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

const selectTriggerVariants = cva('', {
   variants: {
      variant: {
         default: '',
         filter: 'border-border bg-secondary/35 text-muted-foreground hover:bg-accent/50 hover:text-foreground shadow-none',
         nav: "h-auto w-full justify-start gap-3 border-none bg-transparent px-3 py-2 font-medium text-muted-foreground shadow-none hover:bg-accent/50 hover:text-primary focus:ring-0 dark:bg-transparent dark:hover:bg-accent/50 [&_svg:not([class*='text-'])]:text-current",
         icon: 'hover:bg-accent hover:text-accent-foreground dark:hover:bg-input/50 bg-background justify-center gap-0 rounded-full p-0 shadow-xs [&_[data-slot=select-value]]:hidden [&_svg.lucide-chevron-down]:hidden'
      },
      size: {
         default: '',
         compact: 'h-auto w-auto px-2.5 py-1.5 text-xs shadow-none',
         icon: 'size-8'
      }
   },
   defaultVariants: {
      variant: 'default',
      size: 'default'
   }
});

function SelectTrigger({
   className,
   children,
   variant,
   size,
   showChevron = true,
   ...props
}: SelectPrimitive.Trigger.Props & VariantProps<typeof selectTriggerVariants> & { showChevron?: boolean }) {
   return (
      <SelectPrimitive.Trigger
         data-slot="select-trigger"
         className={cn(
            "border-input data-placeholder:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 dark:hover:bg-input/50 flex h-9 w-full cursor-default items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] duration-150 outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
            selectTriggerVariants({ variant, size }),
            className
         )}
         {...props}
      >
         {children}
         {showChevron && <SelectPrimitive.Icon render={<ChevronDownIcon className="size-4 opacity-50" />} />}
      </SelectPrimitive.Trigger>
   );
}

function SelectContent({
   className,
   children,
   align = 'center',
   alignOffset = 0,
   side = 'bottom',
   sideOffset = 4,
   alignItemWithTrigger = true,
   collisionPadding,
   collisionAvoidance,
   ...props
}: SelectPrimitive.Popup.Props &
   Pick<
      SelectPrimitive.Positioner.Props,
      'align' | 'alignOffset' | 'side' | 'sideOffset' | 'alignItemWithTrigger' | 'collisionPadding' | 'collisionAvoidance'
   >) {
   return (
      <SelectPrimitive.Portal>
         <SelectPrimitive.Positioner
            align={align}
            alignOffset={alignOffset}
            side={side}
            sideOffset={sideOffset}
            alignItemWithTrigger={alignItemWithTrigger}
            collisionPadding={collisionPadding}
            collisionAvoidance={collisionAvoidance}
            className="isolate z-50"
         >
            <SelectPrimitive.Popup
               data-slot="select-content"
               data-align-trigger={alignItemWithTrigger}
               className={cn(
                  'bg-popover text-popover-foreground data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 relative z-50 max-h-(--available-height) min-w-32 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-md border shadow-md',
                  !alignItemWithTrigger && 'min-w-(--anchor-width)',
                  className
               )}
               {...props}
            >
               <SelectScrollUpButton />
               <SelectPrimitive.List className="p-1">{children}</SelectPrimitive.List>
               <SelectScrollDownButton />
            </SelectPrimitive.Popup>
         </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
   );
}

function SelectLabel({ className, ...props }: SelectPrimitive.GroupLabel.Props) {
   return <SelectPrimitive.GroupLabel data-slot="select-label" className={cn('text-muted-foreground px-2 py-1.5 text-xs', className)} {...props} />;
}

function SelectItem({ className, children, ...props }: SelectPrimitive.Item.Props) {
   return (
      <SelectPrimitive.Item
         data-slot="select-item"
         className={cn(
            "focus:bg-accent focus:text-accent-foreground [&_svg:not([class*='text-'])]:text-muted-foreground relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-xs outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
            className
         )}
         {...props}
      >
         <span data-slot="select-item-indicator" className="absolute right-2 flex size-3.5 items-center justify-center">
            <SelectPrimitive.ItemIndicator>
               <CheckIcon className="size-4" />
            </SelectPrimitive.ItemIndicator>
         </span>
         <SelectPrimitive.ItemText className="flex items-center gap-2">{children}</SelectPrimitive.ItemText>
      </SelectPrimitive.Item>
   );
}

function SelectSeparator({ className, ...props }: SelectPrimitive.Separator.Props) {
   return (
      <SelectPrimitive.Separator data-slot="select-separator" className={cn('bg-border pointer-events-none -mx-1 my-1 h-px', className)} {...props} />
   );
}

function SelectScrollUpButton({ className, ...props }: SelectPrimitive.ScrollUpArrow.Props) {
   return (
      <SelectPrimitive.ScrollUpArrow
         data-slot="select-scroll-up-button"
         className={cn('bg-popover top-0 z-10 flex w-full cursor-default items-center justify-center py-1', className)}
         {...props}
      >
         <ChevronUpIcon className="size-4" />
      </SelectPrimitive.ScrollUpArrow>
   );
}

function SelectScrollDownButton({ className, ...props }: SelectPrimitive.ScrollDownArrow.Props) {
   return (
      <SelectPrimitive.ScrollDownArrow
         data-slot="select-scroll-down-button"
         className={cn('bg-popover bottom-0 z-10 flex w-full cursor-default items-center justify-center py-1', className)}
         {...props}
      >
         <ChevronDownIcon className="size-4" />
      </SelectPrimitive.ScrollDownArrow>
   );
}

export {
   Select,
   SelectContent,
   SelectGroup,
   SelectItem,
   SelectLabel,
   SelectScrollDownButton,
   SelectScrollUpButton,
   SelectSeparator,
   SelectTrigger,
   SelectValue,
   selectTriggerVariants
};
