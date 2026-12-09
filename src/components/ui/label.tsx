'use client';

import * as React from 'react';

import { cn } from '@/shared/format/helpers';

const labelVariants = {
   default: '',
   plain: 'font-normal',
   caption: 'text-xs text-muted-foreground',
   option: 'rounded-md border px-3 py-2 transition-colors hover:bg-muted/50 has-disabled:cursor-not-allowed has-disabled:opacity-50'
};

function Label({ className, variant = 'default', ...props }: React.ComponentProps<'label'> & { variant?: keyof typeof labelVariants }) {
   return (
      <label
         data-slot="label"
         className={cn(
            'flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 peer-data-disabled:cursor-not-allowed peer-data-disabled:opacity-50',
            labelVariants[variant],
            className
         )}
         {...props}
      />
   );
}

export { Label };
