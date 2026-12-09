import * as React from 'react';

import { Input as InputPrimitive } from '@base-ui/react/input';

import { cn } from '@/shared/format/helpers';

const inputVariants = {
   default: '',
   filled: 'bg-secondary/40 focus:bg-secondary/60',
   bare: 'h-auto rounded-none border-0 bg-transparent px-0 py-0 shadow-none focus-visible:ring-0 dark:bg-transparent'
};

function Input({ className, type, variant = 'default', ...props }: React.ComponentProps<'input'> & { variant?: keyof typeof inputVariants }) {
   return (
      <InputPrimitive
         type={type}
         data-slot="input"
         className={cn(
            'file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
            'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3',
            'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive',
            inputVariants[variant],
            className
         )}
         {...props}
      />
   );
}

export { Input };
