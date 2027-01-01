'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { useBlockedPlayers, usePlayerBlock } from '@/modules/player/operations/member/use-player-block';
import { PlayerAvatar } from '@/modules/player/shared/player-avatar';
import { PlayerName } from '@/modules/social/player-name';

export function BlockedSection() {
   const t = useTranslations();
   const { data: players, isPending, isError } = useBlockedPlayers();
   const { unblock, isPending: isUnblocking } = usePlayerBlock();

   return (
      <Card variant="settings" size="sm">
         <CardHeader>
            <CardTitle>{t('settings.blocked.title')}</CardTitle>
            <CardDescription>{t('settings.blocked.description')}</CardDescription>
         </CardHeader>
         <CardContent>
            {isPending ? (
               <Loader2 className="text-muted-foreground/40 mx-auto my-6 size-5 animate-spin" />
            ) : isError ? (
               <p className="text-destructive text-sm">{t('settings.blocked.failedToLoad')}</p>
            ) : players.length === 0 ? (
               <p className="text-muted-foreground text-sm">{t('settings.blocked.empty')}</p>
            ) : (
               <ul className="divide-border/70 divide-y">
                  {players.map((player) => (
                     <li key={player.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                        <PlayerAvatar src={player.avatar} version={player.avatarVersion} alt={player.name} width={32} height={32} />
                        <div className="min-w-0 flex-1 text-sm">
                           <PlayerName player={player} />
                        </div>
                        <Button
                           type="button"
                           variant="outline"
                           size="sm"
                           className="cursor-pointer"
                           disabled={isUnblocking}
                           onClick={() => unblock(player.id)}
                        >
                           {t('player.unblock')}
                        </Button>
                     </li>
                  ))}
               </ul>
            )}
         </CardContent>
      </Card>
   );
}
