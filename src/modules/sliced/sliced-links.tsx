import { use, type ReactNode } from 'react';

import { Link } from '@tanstack/react-router';
import { cva, cx, type VariantProps } from 'class-variance-authority';

import { SlicedProgress } from '@/modules/sliced/sliced-card';
import { coverUrl } from '@/modules/sliced/sliced-format';
import type { SlicedMap, SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Small } from '@/modules/sliced/sliced-text';
import { DIFFICULTY_TONES, type Tone } from '@/modules/sliced/sliced-tone';
import { generateFlagUrl } from '@/shared/components/country-image';
import { getDifficultyLabel } from '@/shared/format/strings';

export const linkText = 'group-hover/link:underline group-focus-visible/link:underline';
export const linkHoverText = 'group-hover/link:underline';

type LinkShellProps = { className?: string; children: ReactNode };

export function PlayerLink({ id, className, children }: LinkShellProps & { id: string }) {
   if (use(SlicedProgress) === null) return <div className={className}>{children}</div>;
   return (
      <Link to="/u/$playerId" params={{ playerId: id }} target="_blank" rel="noreferrer" className={cx('group/link', className)}>
         {children}
      </Link>
   );
}

export function MapLink({ map, className, children }: LinkShellProps & { map: SlicedMap }) {
   if (use(SlicedProgress) === null) return <div className={className}>{children}</div>;
   return (
      <Link
         to="/leaderboard/$leaderboardId"
         params={{ leaderboardId: String(map.leaderboardId) }}
         target="_blank"
         rel="noreferrer"
         className={cx('group/link', className)}
      >
         {children}
      </Link>
   );
}

const square = cva('flex-none bg-sliced-cover object-cover', {
   variants: {
      size: { card: 'size-13', pick: 'size-28', end: 'size-22', link: 'size-7' }
   },
   defaultVariants: { size: 'card' }
});

export function Cover({ hash, size, className }: VariantProps<typeof square> & { hash: string; className?: string }) {
   return <img className={square({ size, className })} src={coverUrl(hash)} alt="" crossOrigin="anonymous" />;
}

export function Avatar({ src, size }: VariantProps<typeof square> & { src: string }) {
   return (
      <img
         className={square({
            size,
            className: cx('outline-current', size === 'link' ? 'outline-(length:--sliced-link-avatar-ring)' : 'outline-(length:--sliced-avatar-ring)')
         })}
         src={src}
         alt=""
         crossOrigin="anonymous"
      />
   );
}

export function Flag({ country, small = false }: { country: string; small?: boolean }) {
   return <img className={cx('inline w-auto align-[-0.14em]', small ? 'h-[0.82em]' : 'h-[1em]')} src={generateFlagUrl(country)} alt={country} />;
}

export function Diff({ map, tone }: { map: SlicedMap; tone?: Tone }) {
   const entry = DIFFICULTY_TONES.find((candidate) => candidate.difficulty === map.difficulty);
   return (
      <span
         className={cx(
            'inline-block px-1.5 font-pixel font-medium text-sliced-caption text-white uppercase',
            entry && entry.tone === tone ? 'bg-tone-ink' : (entry?.badge ?? 'bg-sliced-muted')
         )}
      >
         {getDifficultyLabel(map.difficulty)}
      </span>
   );
}

export function MapRow({
   map,
   tone,
   muted,
   className,
   children
}: {
   map: SlicedMap;
   tone?: Tone;
   muted?: boolean;
   className?: string;
   children?: ReactNode;
}) {
   return (
      <MapLink map={map} className={cx('flex min-w-0 items-center gap-3', className)}>
         <Cover hash={map.hash} />
         <div className="min-w-0">
            <b className={cx('block truncate font-pixel font-medium text-sliced-name uppercase', linkText)}>{map.songName}</b>
            <Small muted={muted}>
               <Diff map={map} tone={tone} /> {children}
            </Small>
         </div>
      </MapLink>
   );
}

export function PlayerLine({ player, children }: { player: NonNullable<SlicedPlayer['rival']>['player']; children: ReactNode }) {
   return (
      <PlayerLink id={player.id} className="flex min-w-0 items-center gap-3">
         <Avatar src={player.avatar} />
         <div className="min-w-0">
            <b className={cx('font-pixel font-medium text-sliced-heading', linkText)}>{player.name}</b> <Flag country={player.country} />
            {children}
         </div>
      </PlayerLink>
   );
}
