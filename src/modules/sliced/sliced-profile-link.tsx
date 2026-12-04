'use client';

import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { getSlicedPlayerYear } from '@/modules/sliced/actions/sliced';

export function SlicedProfileLink({ player }: { player: { id: string; vanity: string | null; name: string } }) {
   const t = useTranslations('sliced');
   const { data: year } = useQuery({
      queryKey: ['sliced-player-year', player.id],
      queryFn: () => getSlicedPlayerYear({ data: { playerId: player.id } }),
      staleTime: Infinity
   });

   if (!year) return null;

   return (
      <Tooltip>
         <TooltipTrigger asChild>
            <Link
               to="/sliced/$playerId/{-$year}"
               params={{ playerId: player.vanity ?? player.id, year }}
               className="font-pixel bg-primary text-primary-foreground focus-visible:outline-primary shrink-0 px-1.5 py-1 text-xs leading-none tracking-wide whitespace-nowrap uppercase focus-visible:outline-2 focus-visible:outline-offset-2"
            >
               {t('profileLink', { year })}
            </Link>
         </TooltipTrigger>
         <TooltipContent>{t('profileLinkTooltip', { name: player.name, year })}</TooltipContent>
      </Tooltip>
   );
}
