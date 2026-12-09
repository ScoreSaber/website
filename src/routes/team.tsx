import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { Result } from 'better-result';
import { AlertCircle } from 'lucide-react';
import { FaTwitch } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

import type { TeamData, TeamKey, TeamMember } from '@/modules/team/lib/team';
import { Icons } from '@/shared/components/icons';
import { Image } from '@/shared/components/image';
import { cn } from '@/shared/format/helpers';
import { BLURRED_BG_IMAGE_CLASSES, CARD_GRADIENT_CLASSES } from '@/shared/format/styling';
import { buildSeoHead } from '@/shared/seo/metadata';
import { SetPageBackground } from '@/shell/background/page-background-provider';

type TeamTone = 'owner' | 'admin' | 'nat' | 'rt' | 'qat' | 'cat' | 'cct' | 'dev' | 'ppv3' | 'mod';
type SocialKey = 'discord' | 'twitter' | 'twitch' | 'youtube' | 'github';
type TeamPageData = { ok: true; team: TeamData } | { ok: false };
type TeamSectionTitleKey =
   | 'sections.backend'
   | 'sections.admin'
   | 'sections.nat'
   | 'sections.rt'
   | 'sections.qat'
   | 'sections.cat'
   | 'sections.cct'
   | 'sections.frontend'
   | 'sections.mod'
   | 'sections.ppv3';

const TEAM_IMAGE_BASE_URL = 'https://raw.githubusercontent.com/ScoreSaber/scoresaber-team/main/images';

const TEAM_SECTIONS: { key: TeamKey; titleKey: TeamSectionTitleKey; tone: TeamTone; removeUmbra?: boolean }[] = [
   { key: 'Backend', titleKey: 'sections.backend', tone: 'owner' },
   { key: 'Admin', titleKey: 'sections.admin', tone: 'admin', removeUmbra: true },
   { key: 'NAT', titleKey: 'sections.nat', tone: 'nat' },
   { key: 'RT', titleKey: 'sections.rt', tone: 'rt' },
   { key: 'QAT', titleKey: 'sections.qat', tone: 'qat' },
   { key: 'CAT', titleKey: 'sections.cat', tone: 'cat' },
   { key: 'CCT', titleKey: 'sections.cct', tone: 'cct', removeUmbra: true },
   { key: 'Frontend', titleKey: 'sections.frontend', tone: 'dev' },
   { key: 'Mod', titleKey: 'sections.mod', tone: 'mod' },
   { key: 'PPv3', titleKey: 'sections.ppv3', tone: 'ppv3', removeUmbra: true }
];

const TONE_STYLES = {
   owner: {
      hoverBorder: 'hover:border-role-owner',
      groupHoverBorder: 'group-hover:border-role-owner',
      text: 'text-role-owner',
      hoverText: 'hover:text-role-owner'
   },
   admin: {
      hoverBorder: 'hover:border-role-admin',
      groupHoverBorder: 'group-hover:border-role-admin',
      text: 'text-role-admin',
      hoverText: 'hover:text-role-admin'
   },
   nat: {
      hoverBorder: 'hover:border-role-nat',
      groupHoverBorder: 'group-hover:border-role-nat',
      text: 'text-role-nat',
      hoverText: 'hover:text-role-nat'
   },
   rt: {
      hoverBorder: 'hover:border-role-rt',
      groupHoverBorder: 'group-hover:border-role-rt',
      text: 'text-role-rt',
      hoverText: 'hover:text-role-rt'
   },
   qat: {
      hoverBorder: 'hover:border-role-qat',
      groupHoverBorder: 'group-hover:border-role-qat',
      text: 'text-role-qat',
      hoverText: 'hover:text-role-qat'
   },
   cat: {
      hoverBorder: 'hover:border-role-cat',
      groupHoverBorder: 'group-hover:border-role-cat',
      text: 'text-role-cat',
      hoverText: 'hover:text-role-cat'
   },
   cct: {
      hoverBorder: 'hover:border-role-cct',
      groupHoverBorder: 'group-hover:border-role-cct',
      text: 'text-role-cct',
      hoverText: 'hover:text-role-cct'
   },
   dev: {
      hoverBorder: 'hover:border-role-dev',
      groupHoverBorder: 'group-hover:border-role-dev',
      text: 'text-foreground',
      hoverText: 'hover:text-role-dev'
   },
   ppv3: {
      hoverBorder: 'hover:border-role-ppv3',
      groupHoverBorder: 'group-hover:border-role-ppv3',
      text: 'text-role-ppv3',
      hoverText: 'hover:text-role-ppv3'
   },
   mod: {
      hoverBorder: 'hover:border-primary',
      groupHoverBorder: 'group-hover:border-primary',
      text: 'text-primary',
      hoverText: 'hover:text-primary'
   }
};

const MEMBER_TONE_OVERRIDES = new Map<string, TeamTone | 'rainbow'>([
   ['umbranox', 'owner'],
   ['qwasyx', 'rainbow'],
   ['williums', 'rainbow']
]);

const SOCIAL_META = {
   discord: { Icon: Icons.discord, href: (value: string) => `https://discordapp.com/users/${value}` },
   twitter: { Icon: Icons.twitter, href: (value: string) => `https://twitter.com/${value}` },
   twitch: { Icon: FaTwitch, href: (value: string) => `https://twitch.tv/${value}` },
   youtube: { Icon: Icons.youtube, href: (value: string) => `https://youtube.com/channel/${value}` },
   github: { Icon: Icons.github, href: (value: string) => `https://github.com/${value}` }
};

const getTeamPageData = createServerFn({ method: 'GET' }).handler(async (): Promise<TeamPageData> => {
   const { fetchTeam } = await import('@/modules/team/lib/team');
   const result = await fetchTeam();
   return Result.isOk(result) ? { ok: true, team: result.value } : { ok: false };
});

export const Route = createFileRoute('/team')({
   loader: () => getTeamPageData(),
   head: () =>
      buildSeoHead({
         title: 'Team',
         description: 'Meet the ScoreSaber team',
         path: '/team'
      }),
   component: TeamRoute
});

function TeamRoute() {
   const data = Route.useLoaderData();
   const t = useTranslations('team');

   if (!data.ok) {
      return (
         <div className="relative flex-1 overflow-hidden">
            <SetPageBackground src="/images/banner.jpg" />
            <main className="app-container relative z-10 p-4 md:p-8">
               <Alert variant="destructive" className="max-w-2xl">
                  <AlertCircle aria-hidden />
                  <AlertTitle>{t('errorTitle')}</AlertTitle>
                  <AlertDescription>{t('errorDescription')}</AlertDescription>
               </Alert>
            </main>
         </div>
      );
   }

   const team = data.team;
   const imageCandidates = Array.from(
      new Set(Object.values(team.TeamMembers).flatMap((members) => members.map((member) => getTeamImageUrl(member.ProfilePicture))))
   );
   const socialLabels = {
      discord: t('social.discord'),
      twitter: t('social.twitter'),
      twitch: t('social.twitch'),
      youtube: t('social.youtube'),
      github: t('social.github')
   };

   return (
      <div className="relative flex-1 overflow-hidden">
         {imageCandidates.length > 0 && <SetPageBackground src={imageCandidates[0]} candidates={imageCandidates} />}

         <main className="app-container relative z-10 flex flex-col gap-6 p-4 md:p-8">
            <div className="flex flex-col gap-5">
               {TEAM_SECTIONS.map((section) => {
                  const members = team.TeamMembers[section.key].filter((member) => !(section.removeUmbra && member.Name === 'Umbranox'));
                  if (members.length === 0) return null;

                  return (
                     <TeamSection key={section.key} title={t(section.titleKey)} tone={section.tone} members={members} socialLabels={socialLabels} />
                  );
               })}
            </div>
         </main>
      </div>
   );
}

function TeamSection({
   title,
   tone,
   members,
   socialLabels
}: {
   title: string;
   tone: TeamTone;
   members: TeamMember[];
   socialLabels: Record<SocialKey, string>;
}) {
   return (
      <section className="flex flex-col gap-3">
         <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            <div className="from-border h-px flex-1 bg-linear-to-r to-transparent" />
         </div>
         <div className="3xl:grid-cols-4 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {members.map((member) => (
               <TeamMemberCard key={`${title}-${member.Name}`} member={member} tone={tone} socialLabels={socialLabels} />
            ))}
         </div>
      </section>
   );
}

function TeamMemberCard({ member, tone, socialLabels }: { member: TeamMember; tone: TeamTone; socialLabels: Record<SocialKey, string> }) {
   const override = MEMBER_TONE_OVERRIDES.get(member.Name.toLowerCase());
   const isRainbow = override === 'rainbow';
   const toneStyle = TONE_STYLES[override && override !== 'rainbow' ? override : tone];
   const socials: { key: SocialKey; href: string }[] = [];
   if (member.Discord) socials.push({ key: 'discord', href: SOCIAL_META.discord.href(member.Discord) });
   if (member.Twitter) socials.push({ key: 'twitter', href: SOCIAL_META.twitter.href(member.Twitter) });
   if (member.Twitch) socials.push({ key: 'twitch', href: SOCIAL_META.twitch.href(member.Twitch) });
   if (member.YouTube) socials.push({ key: 'youtube', href: SOCIAL_META.youtube.href(member.YouTube) });
   if (member.GitHub) socials.push({ key: 'github', href: SOCIAL_META.github.href(member.GitHub) });
   const profilePictureUrl = getTeamImageUrl(member.ProfilePicture);

   return (
      <article
         className={cn(
            CARD_GRADIENT_CLASSES,
            'transition-border-shadow text-card-foreground group isolate flex flex-col rounded-lg shadow-sm backdrop-blur duration-300 hover:shadow-lg',
            isRainbow ? 'team-rainbow-card team-rainbow-border border-transparent' : toneStyle.hoverBorder
         )}
      >
         <div className="absolute inset-0 opacity-0 dark:opacity-30">
            <Image
               src={profilePictureUrl}
               alt=""
               fill
               sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
               className={BLURRED_BG_IMAGE_CLASSES}
               unoptimized
            />
         </div>
         <div className="from-background/80 via-background/55 to-background/80 absolute inset-0 hidden bg-linear-to-r dark:block" />

         <div className="relative z-20 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 p-3">
            <div
               className={cn(
                  'relative row-span-2 size-13 overflow-hidden rounded-full border-2 border-border bg-muted transition-colors duration-300',
                  isRainbow ? 'overflow-visible rounded-none border-0 bg-transparent' : toneStyle.groupHoverBorder
               )}
            >
               <Image
                  src={profilePictureUrl}
                  alt={member.Name}
                  fill
                  sizes="52px"
                  className={isRainbow ? 'object-contain' : 'object-cover'}
                  unoptimized
               />
            </div>
            <h3
               className={cn(
                  'min-w-0 truncate text-base leading-none font-semibold transition-colors duration-300',
                  isRainbow ? 'team-rainbow-text w-fit max-w-full' : toneStyle.text
               )}
            >
               {member.Name}
            </h3>
            {socials.length > 0 ? (
               <div className="flex min-w-0 flex-wrap gap-1">
                  {socials.map((social) => {
                     const Icon = SOCIAL_META[social.key].Icon;
                     const label = socialLabels[social.key];
                     return (
                        <a
                           key={social.key}
                           href={social.href}
                           target="_blank"
                           rel="external"
                           title={label}
                           aria-label={`${member.Name} ${label}`}
                           className={cn(
                              'text-muted-foreground inline-flex size-6 items-center justify-center rounded-md transition-colors duration-300 hover:bg-accent',
                              isRainbow ? 'hover:text-foreground' : toneStyle.hoverText
                           )}
                        >
                           <Icon className={cn('size-3.5 fill-current', isRainbow && 'team-rainbow-fill')} aria-hidden />
                        </a>
                     );
                  })}
               </div>
            ) : null}
         </div>
      </article>
   );
}

function getTeamImageUrl(profilePicture: string) {
   return `${TEAM_IMAGE_BASE_URL}/${profilePicture}`;
}
