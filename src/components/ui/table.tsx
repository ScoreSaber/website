'use client';

import * as React from 'react';

import { cn } from '@/shared/format/helpers';

function Table({ className, inset = false, ...props }: React.ComponentProps<'table'> & { inset?: boolean }) {
   return (
      <div data-slot="table-container" className="relative w-full overflow-x-auto">
         <table
            data-slot="table"
            className={cn('w-full caption-bottom text-sm', inset && '[&_:is(th,td):first-child]:pl-4 [&_:is(th,td):last-child]:pr-4', className)}
            {...props}
         />
      </div>
   );
}

function TableHeader({ className, sticky = false, ...props }: React.ComponentProps<'thead'> & { sticky?: boolean }) {
   return (
      <thead
         data-slot="table-header"
         className={cn('[&_tr]:border-b', sticky && 'bg-background/85 sticky top-0 z-10 backdrop-blur-sm', className)}
         {...props}
      />
   );
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
   return <tbody data-slot="table-body" className={cn('[&_tr:hover]:bg-muted/50 [&_tr:last-child]:border-0', className)} {...props} />;
}

function TableFooter({ className, ...props }: React.ComponentProps<'tfoot'>) {
   return <tfoot data-slot="table-footer" className={cn('bg-muted/50 border-t font-medium [&>tr]:last:border-b-0', className)} {...props} />;
}

function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
   return <tr data-slot="table-row" className={cn('data-[state=selected]:bg-muted border-b transition-colors', className)} {...props} />;
}

function TableHead({ className, muted = false, ...props }: React.ComponentProps<'th'> & { muted?: boolean }) {
   return (
      <th
         data-slot="table-head"
         className={cn(
            'h-10 px-2 text-left align-middle font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-0.5',
            muted ? 'text-muted-foreground' : 'text-foreground',
            className
         )}
         {...props}
      />
   );
}

const tableCellVariants = {
   default: '',
   muted: 'text-muted-foreground',
   strong: 'font-medium',
   section: 'h-9 px-3 text-xs font-semibold text-muted-foreground',
   empty: 'h-20 text-center text-muted-foreground'
};

function TableCell({ className, variant = 'default', ...props }: React.ComponentProps<'td'> & { variant?: keyof typeof tableCellVariants }) {
   return (
      <td
         data-slot="table-cell"
         className={cn(
            'p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-0.5',
            tableCellVariants[variant],
            className
         )}
         {...props}
      />
   );
}

function TableCaption({ className, ...props }: React.ComponentProps<'caption'>) {
   return <caption data-slot="table-caption" className={cn('text-muted-foreground mt-4 text-sm', className)} {...props} />;
}

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption };
