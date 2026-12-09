'use client';

import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { CheckIcon } from 'lucide-react';

import { cn } from '@/shared/format/helpers';

function Checkbox({ className, accent = false, ...props }: CheckboxPrimitive.Root.Props & { accent?: boolean }) {
   return (
      <CheckboxPrimitive.Root
         data-slot="checkbox"
         className={cn(
            'peer border-input dark:bg-input/30 data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary data-checked:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-4 shrink-0 cursor-default rounded-sm border shadow-xs transition-shadow outline-none focus-visible:ring-3 data-disabled:cursor-not-allowed data-disabled:opacity-50',
            accent &&
               'data-checked:border-profile-accent data-checked:bg-profile-accent data-checked:text-profile-accent-foreground dark:data-checked:bg-profile-accent',
            className
         )}
         {...props}
      >
         <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className="grid place-content-center text-current transition-none">
            <CheckIcon className="size-3.5" />
         </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
   );
}

export { Checkbox };
