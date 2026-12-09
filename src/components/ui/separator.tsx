'use client';

import { Separator as SeparatorPrimitive } from '@base-ui/react/separator';

import { cn } from '@/shared/format/helpers';

function Separator({
   className,
   orientation = 'horizontal',
   variant = 'default',
   size = 'default',
   ...props
}: SeparatorPrimitive.Props & {
   variant?: 'default' | 'gradient' | 'fade';
   size?: 'default' | 'toolbar';
}) {
   return (
      <SeparatorPrimitive
         data-slot="separator"
         orientation={orientation}
         className={cn(
            'shrink-0',
            variant === 'default' && [
               'bg-border',
               'data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full',
               'data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px'
            ],
            variant === 'gradient' && [
               'via-muted-foreground/15 from-transparent to-transparent',
               orientation === 'horizontal' && 'h-px w-full bg-linear-to-r',
               orientation === 'vertical' && 'w-px bg-linear-to-b'
            ],
            variant === 'fade' && [
               'via-border from-border to-transparent',
               orientation === 'horizontal' && 'h-px w-full bg-linear-to-r',
               orientation === 'vertical' && 'w-px bg-linear-to-b'
            ],
            size === 'toolbar' && orientation === 'vertical' && 'h-5',
            className
         )}
         {...props}
      />
   );
}

export { Separator };
