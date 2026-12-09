'use client';

import { useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { FaUserCheck, FaUserFriends, FaUserPlus } from 'react-icons/fa';
import { toast } from 'sonner';
import { useTranslations } from 'use-intl';

import { buttonVariants } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { useAuth } from '@/modules/auth';
import { followPlayer, unfollowPlayer } from '@/modules/player/actions/user/member';
import { cn } from '@/shared/format/helpers';

type FollowState = 'none' | 'follower' | 'following' | 'mutual';

export function PlayerFollowButton({
   playerId,
   compact = false,
   followsViewer = false
}: {
   playerId: string;
   compact?: boolean;
   followsViewer?: boolean;
}) {
   const t = useTranslations();
   const { user } = useAuth();
   const [hovered, setHovered] = useState(false);
   const [stateOverride, setStateOverride] = useState<{ playerId: string; state: FollowState }>();
   const action = useActionMutation();
   const queryClient = useQueryClient();

   if (!user || user.id === playerId) return null;

   const mutual = user.relationships.mutuals.find((item) => item.id === playerId);
   const relationship = mutual ?? user.relationships.following.find((item) => item.id === playerId);
   const resolvedState: FollowState = mutual ? 'mutual' : relationship ? 'following' : followsViewer ? 'follower' : 'none';
   const state = stateOverride?.playerId === playerId ? stateOverride.state : resolvedState;
   const isPlatformFriend = relationship?.relation === 'platform-friend';
   const isFollowing = state === 'following' || state === 'mutual';
   const showUnfollow = isFollowing && hovered && !action.isPending && !isPlatformFriend;
   const iconClass = compact ? 'size-2.5' : undefined;
   const buttonClass = cn(buttonVariants({ variant: 'bare', size: compact ? 'icon' : 'xs', pill: compact }), compact && 'border');

   const label = showUnfollow
      ? t('player.unfollow')
      : state === 'mutual'
        ? t('player.mutual')
        : state === 'following'
          ? t('player.followingStatus')
          : state === 'follower'
            ? t('player.followBack')
            : t('player.follow');
   const StateIcon = state === 'mutual' ? FaUserFriends : state === 'following' ? FaUserCheck : FaUserPlus;

   if (isPlatformFriend) {
      return (
         <Tooltip>
            <TooltipTrigger
               render={
                  <button
                     type="button"
                     disabled
                     className={cn(
                        buttonClass,
                        'border-profile-accent/35 bg-profile-accent/12 text-profile-accent cursor-not-allowed',
                        !compact && 'border'
                     )}
                  />
               }
            >
               <StateIcon className={iconClass} />
               {!compact && label}
            </TooltipTrigger>
            <TooltipContent className="max-w-64 text-center">
               <p>{t('player.platformFriendsTooltip')}</p>
            </TooltipContent>
         </Tooltip>
      );
   }

   function handleClick() {
      action.mutate(isFollowing ? () => unfollowPlayer(playerId) : () => followPlayer(playerId), {
         onSuccess: () => {
            setHovered(false);
            setStateOverride({
               playerId,
               state: isFollowing ? (state === 'mutual' ? 'follower' : 'none') : state === 'follower' ? 'mutual' : 'following'
            });
            void queryClient.invalidateQueries({ queryKey: ['playerRelationships'] });
         },
         onError: () => toast.error(isFollowing ? t('player.failedToUnfollow') : t('player.failedToFollow'))
      });
   }

   const button = (
      <button
         type="button"
         className={cn(
            buttonClass,
            'cursor-pointer',
            showUnfollow
               ? 'border-destructive/20 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive'
               : cn(
                    'border-profile-accent bg-profile-accent',
                    isFollowing
                       ? 'text-profile-accent-active-foreground hover:text-profile-accent-active-foreground'
                       : 'text-profile-accent-foreground hover:text-profile-accent-foreground'
                 )
         )}
         disabled={action.isPending}
         onClick={handleClick}
         onMouseEnter={() => setHovered(true)}
         onMouseLeave={() => setHovered(false)}
         aria-label={compact ? label : undefined}
      >
         {action.isPending ? (
            <Loader2 className={cn('animate-spin', iconClass)} />
         ) : showUnfollow ? (
            <FaUserPlus className={cn('rotate-45', iconClass)} />
         ) : (
            <StateIcon className={iconClass} />
         )}
         {!compact && label}
      </button>
   );

   if (!compact) return button;

   return (
      <Tooltip>
         <TooltipTrigger render={button} />
         <TooltipContent>
            <p>{label}</p>
         </TooltipContent>
      </Tooltip>
   );
}
