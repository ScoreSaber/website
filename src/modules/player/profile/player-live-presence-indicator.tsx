'use client';

import { createContext, useContext, useMemo, useState, type MouseEvent, type ReactNode } from 'react';

import { useQuery } from '@tanstack/react-query';
import { ExternalLink, MonitorPlay, Radio } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { env } from '@/env';
import { getLudusPlayerPresence, getPublicPlayerMatchId } from '@/modules/live/ludus/packets';
import { useLudus, type LudusState } from '@/modules/live/ludus/use-ludus';
import { api } from '@/shared/api/ApiInstance';
import { getArcviewerUrl } from '@/shared/arcviewer-url';
import { cn } from '@/shared/format/helpers';
import { optionalApiData } from '@/shared/result/api';
import { isMobileViewport } from '@/shared/ui-adjacent/viewport';

type PlayerLivePresenceState = Pick<LudusState, 'status' | 'rooms' | 'scores'>;

const PlayerLivePresenceContext = createContext<(PlayerLivePresenceState & { enabled: boolean }) | null>(null);

export function PlayerLivePresenceProvider({ children, enabled = true }: { children: ReactNode; enabled?: boolean }) {
   const ludus = useLudus({ enabled, ludusBaseUrl: env.NEXT_PUBLIC_LUDUS_URL, roomContext: 'PUBLIC_PRESENCE', clientType: 'WEBSITE' });
   const value = useMemo(() => ({ ...ludus, enabled }), [ludus, enabled]);

   return <PlayerLivePresenceContext.Provider value={value}>{children}</PlayerLivePresenceContext.Provider>;
}

export function useLivePlayersState() {
   const ludus = useContext(PlayerLivePresenceContext);
   if (!ludus || !ludus.enabled) return 'unavailable';
   if (ludus.status === 'idle' || ludus.status === 'connecting') return 'loading';

   return ludus.rooms.some((room) => room.playerIds.length > 0) ? 'available' : 'unavailable';
}

export function PlayerLivePresenceIndicator({ playerId, className }: { playerId: string; className?: string }) {
   const ludus = useLudus({ enabled: true, ludusBaseUrl: env.NEXT_PUBLIC_LUDUS_URL, roomContext: 'PUBLIC_PRESENCE', clientType: 'WEBSITE' });

   return ludus.status === 'connected' && ludus.rooms.length > 0 ? <LivePresence playerId={playerId} className={className} ludus={ludus} /> : null;
}

export function PlayerListLivePresenceIndicator({ playerId, className }: { playerId: string; className?: string }) {
   const ludus = useContext(PlayerLivePresenceContext);

   return ludus?.status === 'connected' && ludus.rooms.length > 0 ? (
      <LivePresence playerId={playerId} className={className} ludus={ludus} compact />
   ) : null;
}

function LivePresence({
   playerId,
   className,
   ludus,
   compact = false
}: {
   playerId: string;
   className?: string;
   ludus: PlayerLivePresenceState;
   compact?: boolean;
}) {
   const t = useTranslations();
   const { data: aliases } = useQuery({
      queryKey: ['livePlayerIdAliases'],
      queryFn: () => optionalApiData(api.player.playerControllerGetLivePlayerIdAliases()),
      staleTime: 15_000,
      refetchInterval: 30_000
   });
   const livePlayerId = aliases?.find((alias) => alias.playerId === playerId)?.livePlayerId ?? playerId;
   const matchId = getPublicPlayerMatchId(livePlayerId);
   const presence = useMemo(() => getLudusPlayerPresence(ludus, livePlayerId, matchId), [ludus, livePlayerId, matchId]);
   const [open, setOpen] = useState(false);
   const [loaded, setLoaded] = useState(false);

   if (!presence.connected) return null;

   const liveViewerUrl = getArcviewerUrl({ playerId: livePlayerId });
   const openLiveViewer = (event: MouseEvent<HTMLElement>) => {
      event.stopPropagation();
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || isMobileViewport()) return;

      event.preventDefault();
      setOpen(true);
   };

   return (
      <Dialog
         open={open}
         onOpenChange={(next) => {
            setOpen(next);
            if (!next) setLoaded(false);
         }}
      >
         <a
            href={liveViewerUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={openLiveViewer}
            aria-label={t('player.livePresence.openViewer')}
            className={cn(
               'group text-foreground hover:bg-background/90 hover:text-accent-foreground focus-visible:bg-background/90 focus-visible:ring-ring/50 inline-flex w-fit shrink-0 items-center justify-start overflow-hidden rounded-full leading-none font-semibold whitespace-nowrap transition-all duration-200 ease-out outline-none hover:shadow-md focus-visible:shadow-md focus-visible:ring-3',
               compact
                  ? 'text-4xs h-3.5 max-w-3.5 min-w-3.5 p-0.5 hover:max-w-32 focus-visible:max-w-32'
                  : 'text-3xs h-5 max-w-5 min-w-5 p-1 hover:max-w-40 focus-visible:max-w-40',
               className
            )}
         >
            <span
               className={cn(
                  'ring-background shrink-0 rounded-full transition-shadow duration-150 group-hover:ring-0 group-focus-visible:ring-0',
                  compact ? 'size-2 ring-1' : 'size-2.5 ring-2',
                  presence.playing ? 'bg-chart-primary' : 'bg-status-success'
               )}
               aria-hidden="true"
            />
            <span
               className={cn(
                  'flex items-center overflow-hidden whitespace-nowrap opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100',
                  compact ? 'ml-1' : 'ml-1.5'
               )}
            >
               <span className={cn('leading-none', !compact && '-translate-y-px')}>
                  {presence.playing ? t('player.livePresence.live') : t('player.livePresence.online')}
               </span>
               <span className={cn('bg-primary/45 w-px shrink-0', compact ? 'mx-0.5 h-1.5' : 'mx-1 h-2')} aria-hidden="true" />
               <span className={cn('text-muted-foreground leading-none font-medium normal-case', !compact && '-translate-y-px')}>
                  {t('player.livePresence.spectateCta')}
               </span>
            </span>
         </a>
         <DialogContent className="w-[90vw] max-w-[90vw] sm:max-w-[90vw]" aria-describedby={undefined} showCloseButton>
            <DialogHeader>
               <DialogTitle>
                  <span className="flex items-center gap-2">
                     <Radio className="size-4" />
                     {t('player.livePresence.viewerTitle')}
                     <Tooltip>
                        <TooltipTrigger
                           render={
                              <a
                                 href={liveViewerUrl}
                                 target="_blank"
                                 rel="noopener noreferrer"
                                 aria-label={t('player.livePresence.openViewerNewTab')}
                                 className="text-muted-foreground hover:text-primary transition-colors"
                              />
                           }
                        >
                           <ExternalLink className="size-3" aria-hidden="true" />
                        </TooltipTrigger>
                        <TooltipContent>
                           <p>{t('common.openInNewTab')}</p>
                        </TooltipContent>
                     </Tooltip>
                  </span>
               </DialogTitle>
            </DialogHeader>
            <div className="bg-card relative aspect-video max-h-[80vh] w-full overflow-hidden rounded-md border">
               {!loaded && (
                  <div className="absolute inset-0 flex items-center justify-center">
                     <div className="text-muted-foreground flex items-center gap-2 text-xs">
                        <MonitorPlay className="size-4" />
                        {t('player.livePresence.loading')}
                     </div>
                  </div>
               )}
               {open && (
                  <div className="rounded-inherit absolute inset-0 overflow-hidden">
                     <iframe
                        src={liveViewerUrl}
                        title={t('player.livePresence.viewerTitle')}
                        className={cn(
                           'absolute -inset-px h-[calc(100%+2px)] w-[calc(100%+2px)] border-0 bg-black',
                           loaded ? 'opacity-100' : 'opacity-0'
                        )}
                        onLoad={() => setLoaded(true)}
                        allow="autoplay; clipboard-write; web-share"
                        referrerPolicy="no-referrer"
                        sandbox="allow-scripts allow-same-origin allow-downloads allow-presentation allow-popups allow-popups-to-escape-sandbox"
                        allowFullScreen
                     />
                  </div>
               )}
            </div>
         </DialogContent>
      </Dialog>
   );
}
