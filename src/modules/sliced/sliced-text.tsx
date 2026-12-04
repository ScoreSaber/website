import type { ComponentProps, CSSProperties, ReactNode } from 'react';

import { cva, cx, type VariantProps } from 'class-variance-authority';

const onTone = 'in-data-on-tone:text-inherit in-data-on-tone:opacity-72';

const label = cva(`font-pixel font-medium leading-sliced-snug tracking-sliced-label text-sliced-muted uppercase ${onTone}`, {
   variants: {
      size: {
         card: 'text-sliced-label',
         tile: 'text-sliced-fine',
         link: 'text-sliced-link-label',
         linkTile: 'text-sliced-link-tile-label'
      }
   },
   defaultVariants: { size: 'card' }
});

export function Label({ size, className, ...props }: VariantProps<typeof label> & ComponentProps<'div'>) {
   return <div className={label({ size, className })} {...props} />;
}

export function Small({ muted = false, className, children }: { muted?: boolean; className?: string; children: ReactNode }) {
   return <div className={cx('text-sliced-label', muted && `text-sliced-muted ${onTone}`, className)}>{children}</div>;
}

const title = cva('font-pixel font-medium leading-sliced-tight uppercase', {
   variants: {
      size: {
         card: 'text-sliced-title',
         rival: 'text-sliced-rival',
         song: 'text-sliced-song',
         player: 'text-sliced-end-name'
      }
   },
   defaultVariants: { size: 'card' }
});

export function Title({ size, className, children }: VariantProps<typeof title> & { className?: string; children: ReactNode }) {
   return <div className={title({ size, className })}>{children}</div>;
}

export function Tag({ className, children }: { className?: string; children: ReactNode }) {
   return (
      <div className={cx('self-start bg-tone-ink px-2.4 py-0.7 font-pixel font-medium text-sliced-tag text-tone uppercase', className)}>
         {children}
      </div>
   );
}

const lines = cva('flex flex-col', {
   variants: { spacing: { card: 'gap-2', compact: 'gap-1.4', landscape: 'gap-0.8' } },
   defaultVariants: { spacing: 'card' }
});

export function Lines({ spacing, className, children }: VariantProps<typeof lines> & { className?: string; children: ReactNode }) {
   return <div className={lines({ spacing, className })}>{children}</div>;
}

export const lineRow = cva('flex min-w-0 items-baseline font-pixel font-medium leading-sliced-line whitespace-nowrap uppercase', {
   variants: { landscape: { false: 'gap-2 text-sliced-line', true: 'gap-0.9 text-sliced-link-line' } },
   defaultVariants: { landscape: false }
});

export function LineLabel({ children }: { children: ReactNode }) {
   return <span className="text-sliced-muted">{children}</span>;
}

export function LineDots({ landscape = false }: { landscape?: boolean }) {
   return (
      <span
         className={cx(
            'flex-1 border-dotted border-sliced-leader',
            landscape ? 'min-w-1 -translate-y-0.4 border-b-(length:--sliced-hairline)' : 'min-w-3 -translate-y-0.9 border-b-(length:--sliced-rule)'
         )}
      />
   );
}

export function LineValue({ className, style, children }: { className?: string; style?: CSSProperties; children: ReactNode }) {
   return (
      <b className={cx('truncate font-medium', className)} style={style}>
         {children}
      </b>
   );
}

export function Line({ label, children }: { label: ReactNode; children: ReactNode }) {
   return (
      <div className={lineRow()}>
         <LineLabel>{label}</LineLabel>
         <LineDots />
         <LineValue>{children}</LineValue>
      </div>
   );
}

export function Axis({ children }: { children: ReactNode }) {
   return (
      <div className="mt-1.4 font-pixel text-sliced-caption text-sliced-muted relative flex justify-between font-medium uppercase">{children}</div>
   );
}
