'use client';

import { Loader2 } from 'lucide-react';
import { FaThumbsDown, FaThumbsUp } from 'react-icons/fa';
import { FaCircleMinus } from 'react-icons/fa6';
import { useTranslations } from 'use-intl';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { qatVote } from '@/modules/rank-requests/actions/qat';
import { rtVote } from '@/modules/rank-requests/actions/rt';
import { cn } from '@/shared/format/helpers';

type VoteValue = 'UPVOTE' | 'DOWNVOTE' | 'NEUTRAL';

interface VoteItem {
   value: VoteValue;
   icon: typeof FaThumbsUp;
   count: number;
   activeClass: string;
   hoverClass: string;
   label: string;
}

interface VoteSectionProps {
   label: string;
   votes: { upvotes: number; downvotes: number; neutrals?: number; myVote?: VoteValue | null };
   difficultyId?: number;
   group?: 'RT' | 'QAT';
   canVote?: boolean;
}

export function VoteSection({ label, votes, difficultyId, group, canVote }: VoteSectionProps) {
   const t = useTranslations();
   const action = useActionMutation();

   function handleVote(vote: VoteValue) {
      if (!canVote || difficultyId == null || !group) return;
      if (group === 'RT' && vote === 'NEUTRAL') return;

      const isRemovingVote = votes.myVote === vote;
      const voteLabel =
         vote === 'UPVOTE' ? t('rankRequest.upvoteLower') : vote === 'DOWNVOTE' ? t('rankRequest.downvoteLower') : t('rankRequest.neutralLower');
      const successLabel = isRemovingVote
         ? t('rankRequest.voteRemovedDetail', { vote: voteLabel })
         : t('rankRequest.voteRecordedDetail', { vote: voteLabel });
      const runVote = group === 'RT' ? () => rtVote(difficultyId, vote === 'DOWNVOTE' ? 'DOWNVOTE' : 'UPVOTE') : () => qatVote(difficultyId, vote);

      action.runKeyed(vote, runVote, successLabel, t('rankRequest.failedToVote'));
   }

   const pendingVote = action.pendingKey;

   const items: VoteItem[] = [
      {
         value: 'UPVOTE',
         icon: FaThumbsUp,
         count: votes.upvotes,
         activeClass: 'text-vote-up',
         hoverClass: 'hover:text-vote-up',
         label: t('rankRequest.upvote')
      }
   ];
   if (group !== 'RT') {
      items.push({
         value: 'NEUTRAL',
         icon: FaCircleMinus,
         count: votes.neutrals ?? 0,
         activeClass: 'text-vote-neutral',
         hoverClass: 'hover:text-vote-neutral',
         label: t('rankRequest.neutral')
      });
   }
   items.push({
      value: 'DOWNVOTE',
      icon: FaThumbsDown,
      count: votes.downvotes,
      activeClass: 'text-vote-down',
      hoverClass: 'hover:text-vote-down',
      label: t('rankRequest.downvote')
   });

   return (
      <div className="flex items-center gap-3 text-sm">
         <span className="text-muted-foreground text-xs font-semibold uppercase">{label}</span>
         <div className="flex items-center gap-2.5">
            {items.map(({ value, icon: Icon, count, activeClass, hoverClass, label: voteLabel }) => {
               if (value === 'NEUTRAL' && count === 0 && !canVote) return null;

               const isActive = votes.myVote === value;
               const showSpinner = pendingVote === value;

               return (
                  <span
                     key={value}
                     className={cn(
                        'flex items-center gap-1 transition-colors',
                        isActive ? activeClass : 'text-muted-foreground',
                        canVote && 'cursor-pointer',
                        canVote && pendingVote == null && hoverClass,
                        pendingVote != null && 'pointer-events-none opacity-60'
                     )}
                     onClick={() => handleVote(value)}
                     role={canVote ? 'button' : undefined}
                     aria-label={canVote ? voteLabel : undefined}
                  >
                     {showSpinner ? <Loader2 className="size-3 animate-spin" /> : <Icon className="size-3" />}
                     {count}
                  </span>
               );
            })}
         </div>
      </div>
   );
}
