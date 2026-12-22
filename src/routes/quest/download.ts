import { createFileRoute } from '@tanstack/react-router';
import { Result } from 'better-result';
import { z } from 'zod';

import { fetchQuestRelease } from '@/modules/quest/lib/releases';

const questDownloadSearchSchema = z.object({
   game: z.string().optional()
});

export const Route = createFileRoute('/quest/download')({
   validateSearch: (search) => questDownloadSearchSchema.parse(search),
   server: {
      handlers: {
         GET: ({ request }) => redirectToQuestDownload(new URL(request.url).searchParams.get('game'))
      }
   }
});

async function redirectToQuestDownload(gameVersion: string | null) {
   const release = await fetchQuestRelease();
   if (Result.isError(release)) {
      return Response.json({ error: 'failed to load release' }, { status: 502 });
   }

   const { downloads } = release.value;
   const download = gameVersion ? downloads.find((d) => d.gameVersion === gameVersion) : downloads[0];
   if (!download) {
      return Response.json({ error: 'no download for this game version' }, { status: 404 });
   }

   return new Response(null, { status: 302, headers: { Location: download.url, 'Cache-Control': 'no-store' } });
}
