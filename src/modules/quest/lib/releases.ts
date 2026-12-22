import '@tanstack/react-start/server-only';

import { Result, TaggedError } from 'better-result';
import * as z from 'zod';

import { createGithubJsonFetcher } from '@/shared/result/github';

const githubReleaseSchema = z.object({
   tag_name: z.string(),
   published_at: z.string(),
   html_url: z.url(),
   assets: z.array(z.object({ name: z.string(), browser_download_url: z.url() }))
});

export type QuestRelease = {
   version: string;
   publishedAt: string;
   htmlUrl: string;
   downloads: { gameVersion: string; url: string }[];
};

const QMOD_NAME = /^ScoreSaber-(\d+\.\d+\.\d+)\.qmod$/;

class QuestReleaseError extends TaggedError('QuestReleaseError')<{
   message: string;
   status: number | null;
   cause: unknown;
}> {}

const fetchLatestGithubRelease = createGithubJsonFetcher(
   'https://api.github.com/repos/ScoreSaber/quest-mod/releases/latest',
   githubReleaseSchema,
   (input) => new QuestReleaseError(input),
   'quest release fetch',
   5 * 60 * 1000
);

export async function fetchQuestRelease() {
   return Result.map(await fetchLatestGithubRelease(), toQuestRelease);
}

function toQuestRelease(release: z.infer<typeof githubReleaseSchema>): QuestRelease {
   return {
      version: release.tag_name.replace(/^v/, ''),
      publishedAt: release.published_at,
      htmlUrl: release.html_url,
      downloads: release.assets
         .flatMap((asset) => {
            const gameVersion = asset.name.match(QMOD_NAME)?.[1];
            return gameVersion ? [{ gameVersion, url: asset.browser_download_url }] : [];
         })
         .sort((a, b) => b.gameVersion.localeCompare(a.gameVersion, 'en', { numeric: true }))
   };
}
