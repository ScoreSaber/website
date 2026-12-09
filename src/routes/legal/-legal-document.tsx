import type { ReactNode } from 'react';

import { LegalLastUpdated } from './-last-updated';

import { Card } from '@/components/ui/card';

import { cn } from '@/shared/format/helpers';

export function LegalDocument({ title, printable = true, children }: { title: string; printable?: boolean; children: ReactNode }) {
   return (
      <div className={cn(printable && 'legal-print-page', 'mx-auto w-full max-w-3xl px-4 py-8 sm:py-12')}>
         <Card>
            <article
               className={cn(
                  'space-y-4 px-6 text-sm leading-relaxed sm:px-8 print:px-0',
                  '[&_h1]:text-3xl [&_h1]:font-bold [&_h1]:tracking-tight',
                  '[&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight',
                  '[&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-semibold',
                  '[&_h4]:mt-4 [&_h4]:font-semibold [&_h4]:text-foreground',
                  '[&_p]:text-muted-foreground',
                  '[&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6 [&_ul]:text-muted-foreground',
                  '[&_ol]:text-muted-foreground',
                  '[&_strong]:font-semibold [&_strong]:text-foreground',
                  '[&_a]:text-primary [&_a]:underline-offset-4 [&_a:hover]:underline'
               )}
            >
               <header className="space-y-1">
                  <h1>{title}</h1>
                  <LegalLastUpdated />
               </header>
               {children}
            </article>
         </Card>
      </div>
   );
}
