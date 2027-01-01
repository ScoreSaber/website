'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'use-intl';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { useAuth } from '@/modules/auth';
import { blockPlayer, unblockPlayer } from '@/modules/player/actions/user/member';
import { useRefreshSocial } from '@/modules/social/queries';
import { api } from '@/shared/api/ApiInstance';
import { queryApiData } from '@/shared/result/api';

export function useBlockedPlayers() {
   const { user } = useAuth();
   return useQuery({
      queryKey: ['blockedPlayers', user?.id],
      queryFn: async () => (await queryApiData(api.player.playerBlockControllerGetBlockedPlayers())).players,
      enabled: user !== null
   });
}

export function usePlayerBlock() {
   const t = useTranslations('player');
   const queryClient = useQueryClient();
   const refreshSocial = useRefreshSocial();
   const action = useActionMutation();

   function refresh() {
      void queryClient.invalidateQueries({ queryKey: ['blockedPlayers'] });
      void refreshSocial();
   }

   return {
      isPending: action.isPending,
      block: (playerId: string) => action.run(() => blockPlayer({ data: playerId }), t('blocked'), t('failedToBlock'), refresh),
      unblock: (playerId: string) => action.run(() => unblockPlayer({ data: playerId }), t('unblocked'), t('failedToUnblock'), refresh)
   };
}
