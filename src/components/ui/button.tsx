import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/shared/format/helpers';

const buttonVariants = cva(
   "inline-flex cursor-default touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[background-color,color,border-color,opacity,box-shadow,scale] duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive active:scale-[0.96] data-[slot=dropdown-menu-trigger]:active:!scale-100 data-[slot=popover-trigger]:active:!scale-100",
   {
      variants: {
         variant: {
            default: 'bg-primary text-primary-foreground hover:bg-primary/90',
            destructive:
               'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60',
            'destructive-outline':
               'border border-destructive/45 bg-background text-destructive shadow-xs hover:bg-destructive/10 hover:text-destructive dark:bg-input/30 dark:hover:bg-destructive/20',
            'destructive-ghost': 'text-muted-foreground hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/20',
            outline:
               'border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50',
            secondary: 'bg-secondary/60 text-secondary-foreground hover:bg-secondary/40',
            ghost: 'hover:bg-accent hover:text-primary dark:hover:bg-accent/50',
            muted: 'text-muted-foreground hover:bg-accent hover:text-foreground dark:hover:bg-accent/50',
            bare: 'text-muted-foreground hover:text-foreground',
            menu: 'text-muted-foreground hover:bg-accent hover:text-primary dark:hover:bg-accent/50',
            'menu-filled': 'border bg-background/35 text-foreground/80 hover:border-primary/35 hover:bg-background/35 hover:text-primary',
            nav: 'text-muted-foreground hover:bg-accent/50 hover:text-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-accent dark:data-[state=active]:text-primary',
            overlay: 'border border-border/40 bg-background/80 text-foreground/80 shadow-xs backdrop-blur hover:bg-background hover:text-foreground',
            reel: 'text-white drop-shadow-md hover:text-white/80',
            twitch:
               'cursor-pointer border border-[#9146ff]/35 bg-[#9146ff]/10 text-[#bf94ff] hover:border-[#9146ff]/55 hover:bg-[#9146ff]/15 hover:text-[#d8c2ff]',
            'ghost-icon': 'text-muted-foreground/50 hover:text-primary active:!scale-100',
            filter:
               'border bg-secondary/35 text-muted-foreground hover:bg-accent/50 hover:text-foreground data-[state=active]:border-transparent data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:hover:bg-primary/90',
            link: 'text-primary underline-offset-4 hover:underline active:!scale-100'
         },
         size: {
            default: 'h-9 px-4 py-2 has-[>svg]:px-3',
            xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
            sm: 'h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5',
            lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
            compact: 'h-7 rounded-sm px-2 text-xs md:h-8 md:rounded-md md:px-2.5 md:text-sm',
            menu: 'h-8 w-full justify-start gap-1.5 px-2.5 text-xs-plus',
            nav: 'h-auto gap-3 px-3 py-2',
            filter: 'h-auto rounded-md px-2.5 py-1.5 text-xs gap-2',
            bare: 'size-auto gap-1 p-0',
            reel: "size-12 flex-col gap-0.5 text-xs [&_svg:not([class*='size-'])]:size-7",
            icon: 'size-9',
            'icon-xs': "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
            'icon-sm': 'size-8',
            'icon-lg': 'size-10'
         },
         pill: {
            true: 'rounded-full'
         }
      },
      defaultVariants: {
         variant: 'default',
         size: 'default'
      }
   }
);

function Button({ className, variant = 'default', size = 'default', pill, ...props }: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
   return (
      <ButtonPrimitive
         data-slot="button"
         data-variant={variant}
         data-size={size}
         className={cn(buttonVariants({ variant, size, pill, className }))}
         {...props}
      />
   );
}

export { Button, buttonVariants };
