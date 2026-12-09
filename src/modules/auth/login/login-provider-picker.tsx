'use client';

import type { ComponentType, HTMLAttributes, ReactNode } from 'react';
import { useState } from 'react';

import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { Icons } from '@/shared/components/icons';
import { Image } from '@/shared/components/image';
import { cn } from '@/shared/format/helpers';

type ProviderIcon = ComponentType<HTMLAttributes<SVGElement>>;

interface LoginProviderPickerProps {
   steamHref: string;
   patreonHref: string;
   discordHref: string;
   onPasswordSelect: () => void;
   onMetaSelect: () => void;
}

interface ProviderIconButtonProps {
   icon?: ProviderIcon;
   label: string;
   href?: string;
   onClick?: () => void;
   tooltip?: string;
   tabIndex?: number;
   children?: ReactNode;
}

export function LoginProviderPicker({ steamHref, patreonHref, discordHref, onPasswordSelect, onMetaSelect }: LoginProviderPickerProps) {
   const t = useTranslations();
   const [isExpanded, setIsExpanded] = useState(false);

   const renderPrimaryProviders = (tabIndex?: number) => (
      <>
         <ProviderIconButton label={t('common.scoreSaber')} onClick={onPasswordSelect} tabIndex={tabIndex}>
            <Image src="/scoresaber.svg" width={32} height={32} alt={t('common.scoreSaber')} className="size-8" />
         </ProviderIconButton>
         <ProviderIconButton icon={Icons.steam} label={t('common.providers.STEAM')} href={steamHref} tabIndex={tabIndex} />
         <ProviderIconButton
            icon={Icons.meta}
            label={t('common.providers.OCULUS')}
            onClick={onMetaSelect}
            tooltip={t('login.metaProviderTooltip')}
            tabIndex={tabIndex}
         />
      </>
   );

   return (
      <div className="relative flex h-32 flex-col items-center">
         <div className="relative h-16 w-full">
            <div
               aria-hidden={isExpanded}
               className={cn(
                  'absolute inset-0 flex translate-x-5 items-center justify-center gap-1.5 transition-opacity duration-200 ease-out sm:gap-3',
                  isExpanded ? 'pointer-events-none opacity-0' : 'opacity-100'
               )}
            >
               {renderPrimaryProviders(isExpanded ? -1 : undefined)}
               <Button
                  variant="muted"
                  size="icon-sm"
                  pill
                  aria-label={t('login.showOtherMethods')}
                  aria-expanded={isExpanded}
                  onClick={() => setIsExpanded(true)}
                  tabIndex={isExpanded ? -1 : undefined}
               >
                  <ChevronRight data-icon />
               </Button>
            </div>
            <div
               aria-hidden={!isExpanded}
               className={cn(
                  'absolute inset-0 flex translate-x-5 items-center justify-center gap-1.5 whitespace-nowrap transition-opacity duration-200 ease-out sm:gap-3',
                  isExpanded ? 'opacity-100' : 'pointer-events-none opacity-0'
               )}
            >
               {renderPrimaryProviders(isExpanded ? undefined : -1)}
               <ProviderIconButton
                  icon={Icons.patreon}
                  label={t('common.providers.PATREON')}
                  href={patreonHref}
                  tabIndex={isExpanded ? undefined : -1}
               />
               <ProviderIconButton
                  icon={Icons.discordColor}
                  label={t('common.providers.DISCORD')}
                  href={discordHref}
                  tabIndex={isExpanded ? undefined : -1}
               />
               <Button
                  variant="muted"
                  size="icon-sm"
                  pill
                  aria-label={t('login.hideOtherMethods')}
                  onClick={() => setIsExpanded(false)}
                  tabIndex={isExpanded ? undefined : -1}
               >
                  <ChevronRight data-icon className="rotate-180" />
               </Button>
            </div>
         </div>
         <p
            aria-hidden={!isExpanded}
            className={cn(
               'text-muted-foreground/80 pointer-events-none absolute top-16 mt-3 w-72 text-xs text-pretty transition-opacity duration-200 ease-out',
               isExpanded ? 'opacity-100' : 'opacity-0'
            )}
         >
            {t('login.secondaryDescription')}
         </p>
      </div>
   );
}

function ProviderIconButton({ icon: Icon, label, href, onClick, tooltip, tabIndex, children }: ProviderIconButtonProps) {
   const content = (
      <>
         {children ?? (Icon ? <Icon className="size-7 fill-current" aria-hidden /> : null)}
         <span className="sr-only">{label}</span>
      </>
   );

   const button = href ? (
      <Button
         variant="overlay"
         size="icon"
         nativeButton={false}
         className="size-14 cursor-pointer sm:size-16"
         render={<a href={href} aria-label={label} tabIndex={tabIndex} />}
      >
         {content}
      </Button>
   ) : (
      <Button type="button" variant="overlay" size="icon" tabIndex={tabIndex} aria-label={label} onClick={onClick} className="size-14 sm:size-16">
         {content}
      </Button>
   );

   if (!tooltip) return button;

   return (
      <Tooltip>
         <TooltipTrigger render={button} />
         <TooltipContent>{tooltip}</TooltipContent>
      </Tooltip>
   );
}
