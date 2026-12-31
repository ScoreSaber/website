'use client';

import type { ReactNode } from 'react';

import { Drawer as DrawerPrimitive } from '@base-ui/react/drawer';

import { cn } from '@/shared/format/helpers';

function Drawer(props: DrawerPrimitive.Root.Props) {
   return <DrawerPrimitive.Root data-slot="drawer" {...props} />;
}

function DrawerContent({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
   return (
      <DrawerPrimitive.VirtualKeyboardProvider>
         <DrawerPrimitive.Portal>
            <DrawerPrimitive.Viewport className="fixed inset-0 z-50 flex touch-none items-end">
               <DrawerPrimitive.Popup
                  data-slot="drawer-content"
                  initialFocus={false}
                  className={cn(
                     'bg-background flex w-full translate-y-(--drawer-swipe-movement-y) flex-col rounded-t-2xl border-t shadow-lg outline-none',
                     'transition-transform duration-400 ease-out data-ending-style:translate-y-full data-starting-style:translate-y-full data-swiping:duration-0 data-swiping:select-none',
                     className
                  )}
               >
                  <div className="shrink-0 py-3">
                     <div className="bg-muted-foreground/40 mx-auto h-1 w-10 rounded-full" />
                     <DrawerPrimitive.Title className="sr-only">{title}</DrawerPrimitive.Title>
                  </div>
                  <DrawerPrimitive.Content className="pb-safe min-h-0 flex-1 touch-auto overflow-y-auto overscroll-contain">
                     <div className="px-4 pb-4">{children}</div>
                  </DrawerPrimitive.Content>
               </DrawerPrimitive.Popup>
            </DrawerPrimitive.Viewport>
         </DrawerPrimitive.Portal>
      </DrawerPrimitive.VirtualKeyboardProvider>
   );
}

export { Drawer, DrawerContent };
