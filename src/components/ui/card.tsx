import * as React from 'react';

import { cn } from '@/shared/format/helpers';

const cardSurfaceVariants = {
   default: 'bg-card text-card-foreground rounded-xl border shadow-sm',
   settings: 'bg-background/35 text-card-foreground rounded-lg border shadow-none'
};

const cardSizes = {
   default: 'gap-6 py-6',
   sm: 'gap-4 py-5',
   flush: 'gap-0 py-0'
};

function Card({
   className,
   variant = 'default',
   size = 'default',
   ...props
}: React.ComponentProps<'div'> & {
   variant?: keyof typeof cardSurfaceVariants;
   size?: keyof typeof cardSizes;
}) {
   return (
      <div
         data-slot="card"
         data-size={size}
         className={cn('group/card flex flex-col', cardSizes[size], cardSurfaceVariants[variant], className)}
         {...props}
      />
   );
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
   return (
      <div
         data-slot="card-header"
         className={cn(
            '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 px-6 group-data-[size=sm]/card:px-5 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6',
            className
         )}
         {...props}
      />
   );
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
   return (
      <div
         data-slot="card-title"
         className={cn('leading-none font-semibold group-data-[size=sm]/card:text-base group-data-[size=sm]/card:leading-normal', className)}
         {...props}
      />
   );
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
   return <div data-slot="card-description" className={cn('text-muted-foreground text-sm', className)} {...props} />;
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
   return <div data-slot="card-action" className={cn('col-start-2 row-span-2 row-start-1 self-start justify-self-end', className)} {...props} />;
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
   return <div data-slot="card-content" className={cn('px-6 group-data-[size=sm]/card:px-5', className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
   return (
      <div data-slot="card-footer" className={cn('flex items-center px-6 group-data-[size=sm]/card:px-5 [.border-t]:pt-6', className)} {...props} />
   );
}

export { Card, CardHeader, CardFooter, CardTitle, CardAction, CardDescription, CardContent, cardSurfaceVariants };
