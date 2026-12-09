'use client';

import { Separator } from '@/components/ui/separator';

import { useAuth } from '@/modules/auth';
import { PlayerBio } from '@/modules/player/profile/player-bio';
import { PlayerBioEditor } from '@/modules/player/profile/player-bio-editor';
import Permissions from '@/shared/permissions';

export function PlayerBioSection({
   bio,
   sanitizedBio,
   playerId,
   showSeparator
}: {
   bio: string;
   sanitizedBio: string;
   playerId: string;
   showSeparator: boolean;
}) {
   const { user } = useAuth();
   const canEditBio = user?.id === playerId && Permissions.isSupporter(user.permissions);

   if (!sanitizedBio && !canEditBio) return null;

   return (
      <div className="py-4">
         {showSeparator && <Separator variant="gradient" className="mb-4" />}
         {canEditBio ? <PlayerBioEditor bio={bio} /> : <PlayerBio sanitizedBio={sanitizedBio} />}
      </div>
   );
}
