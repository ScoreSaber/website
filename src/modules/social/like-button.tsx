'use client';

import { useImperativeHandle, useState, type ComponentProps, type Ref } from 'react';

import { useMutation } from '@tanstack/react-query';
import { useLocation, useNavigate } from '@tanstack/react-router';
import { Heart } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { useAuth } from '@/modules/auth';
import { cn, formatNumber } from '@/shared/format/helpers';
import { unwrapAction, type ActionResult } from '@/shared/result/action';

interface LikeButtonProps extends Pick<ComponentProps<typeof Button>, 'variant' | 'size' | 'pill' | 'className'> {
   liked: boolean;
   count: number;
   onToggleAction: (liked: boolean) => Promise<ActionResult>;
   likeRef?: Ref<() => void>;
}

export function LikeButton({ liked, count, onToggleAction, likeRef, className, ...buttonProps }: LikeButtonProps) {
   const t = useTranslations('comments');
   const { user } = useAuth();
   const navigate = useNavigate();
   const href = useLocation({ select: (location) => location.href });
   const [override, setOverride] = useState<boolean | null>(null);
   const active = override ?? liked;
   const total = count + Number(active) - Number(liked);
   const mutation = useMutation({
      mutationFn: async (next: boolean) => unwrapAction(await onToggleAction(next)),
      onError: (_error, next) => {
         setOverride(!next);
         toast.error(t('likeFailed'));
      }
   });

   function handleClick() {
      if (!user) {
         void navigate({ to: '/login', search: { redirectTo: href } });
         return;
      }
      if (mutation.isPending) return;
      setOverride(!active);
      mutation.mutate(!active);
   }

   useImperativeHandle(likeRef, () => () => {
      if (!active) handleClick();
   });

   return (
      <Button
         type="button"
         {...buttonProps}
         onClick={handleClick}
         aria-pressed={active}
         aria-label={active ? t('unlike') : t('like')}
         className={cn('cursor-pointer', className)}
      >
         <Heart className={cn(active && 'text-destructive fill-current')} />
         {total > 0 && <span className={cn('tabular-nums', active && 'text-destructive')}>{formatNumber(total)}</span>}
      </Button>
   );
}
