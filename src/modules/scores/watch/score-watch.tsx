'use client';

import { useState } from 'react';

import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { ChevronDown, VideoOff } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { ScoreStats } from '@/modules/scores/score-stats';
import { ScoreStatsDetail } from '@/modules/scores/score-stats-detail';
import { useAutoplayNext } from '@/modules/scores/watch/autoplay-preference';
import { ScoreVideo } from '@/modules/scores/watch/score-video';
import { ScoreWatchRail } from '@/modules/scores/watch/score-watch-rail';
import { setScoreLike } from '@/modules/social/actions';
import { CommentSection } from '@/modules/social/comment-section';
import { LikeButton } from '@/modules/social/like-button';
import { DifficultyPill } from '@/modules/songs/difficulty-pill';
import { ReplayFrame } from '@/modules/watch/replay-frame';
import { useImmersive } from '@/modules/watch/use-immersive';
import { ViewerBackdrop } from '@/modules/watch/viewer-frame';
import { MapCredits, WatchActions, WatchHeader } from '@/modules/watch/watch-header';
import { WatchLayout } from '@/modules/watch/watch-layout';
import type {
   PlayerControllerGetPlayerBasicResponse,
   ScoreControllerGetRelatedScoresResponse,
   ScoreControllerGetScoreResponse
} from '@/shared/api/generated/ApiParams';
import { getReplayArcviewerUrl } from '@/shared/arcviewer-url';
import { DeviceDisplay } from '@/shared/components/device-display';
import { Time } from '@/shared/components/time';
import { buildSongInfoProps, cn, formatNumber, getHmdName, isLegacyAccuracyScore } from '@/shared/format/helpers';
import { isLeaderboardRanked } from '@/shared/format/styling';
import type { ViewerMessage } from '@/shared/viewer-messages';

const mapDifficultyRoute = getRouteApi('/map/$id/difficulty/$leaderboardId');

const finishedScoreIds = new Set<number>();

interface ScoreWatchProps {
   detail: ScoreControllerGetScoreResponse;
   related: ScoreControllerGetRelatedScoresResponse | null;
   player: PlayerControllerGetPlayerBasicResponse | null;
   commentId?: number;
   startTime?: number;
}

export function ScoreWatch({ detail, related, player, commentId, startTime }: ScoreWatchProps) {
   const t = useTranslations();
   const navigate = useNavigate();
   const autoplayNext = useAutoplayNext();
   const [theatre, setTheatre] = useState(false);
   const { score, leaderboard } = detail;
   const immersive = useImmersive(score.hasReplay);
   const song = buildSongInfoProps(leaderboard);
   const viewer = score.hasReplay ? { url: getReplayArcviewerUrl({ scoreId: score.id.toString() }), label: t('score.openReplayNewTab') } : null;

   function handleViewerMessage(message: ViewerMessage) {
      immersive.handleMessage(message);
      if (message.type !== 'chroviewer:ended') return;
      finishedScoreIds.add(score.id);
      const next = related?.similar.find((play) => !finishedScoreIds.has(play.score.id));
      if (autoplayNext && next) void navigate({ to: '/score/$scoreId', params: { scoreId: next.score.id } });
   }

   return (
      <WatchLayout
         theatre={theatre}
         immersive={immersive}
         player={
            <>
               <ViewerBackdrop src={leaderboard.map.coverUrl}>
                  {!score.hasReplay && (
                     <>
                        <VideoOff className="size-8 opacity-60" />
                        {t('score.noReplayAvailable')}
                     </>
                  )}
               </ViewerBackdrop>
               {score.hasReplay && <ReplayFrame scoreId={score.id} startTime={startTime} onMessageAction={handleViewerMessage} />}
            </>
         }
         rail={related && <ScoreWatchRail detail={detail} related={related} />}
      >
         <WatchHeader
            cover={song.coverImage}
            title={
               <>
                  <mapDifficultyRoute.Link
                     params={{ id: leaderboard.map.id, leaderboardId: leaderboard.id }}
                     search={{ page: 1 }}
                     className="hover:text-primary min-w-0 transition-colors"
                  >
                     {[leaderboard.map.songName, leaderboard.map.songSubName].filter(Boolean).join(' ')}
                  </mapDifficultyRoute.Link>
                  <DifficultyPill
                     className="static"
                     difficultyValue={song.difficultyValue}
                     difficultyName={song.difficultyName}
                     starValue={song.starValue}
                  />
                  <ScoreVideo scoreId={score.id} playerId={score.player.id} youtubeId={detail.youtubeId} />
               </>
            }
            subtitle={<MapCredits map={leaderboard.map} />}
            count={score.hasReplay && score.replayViewCount !== undefined ? t('score.replayViews', { count: score.replayViewCount }) : undefined}
            player={score.player}
            stats={player?.stats}
            actions={
               <>
                  <LikeButton
                     key={score.id}
                     variant="secondary"
                     size="sm"
                     pill
                     liked={detail.social.liked}
                     count={detail.social.likeCount}
                     onToggleAction={(liked) => setScoreLike({ data: { id: score.id, liked } })}
                  />
                  <WatchActions path={`/score/${score.id}`} viewer={viewer} theatre={theatre} immersive={immersive} onTheatreAction={setTheatre} />
               </>
            }
         />
         <ScoreDescription key={`description-${score.id}`} detail={detail} />
         <CommentSection key={`comments-${score.id}`} target={{ scoreId: score.id }} pinnedId={commentId} highlightPinned className="mt-2" />
      </WatchLayout>
   );
}

function ScoreDescription({ detail }: { detail: ScoreControllerGetScoreResponse }) {
   const t = useTranslations('score');
   const [expanded, setExpanded] = useState(false);
   const { score, leaderboard } = detail;
   const ranked = isLeaderboardRanked(leaderboard);
   const ppContext = ranked ? { leaderboard, mods: score.mods } : undefined;

   return (
      <div className="flex flex-col gap-3 border-t pt-4 text-sm">
         <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="font-semibold tabular-nums">#{formatNumber(score.rank)}</span>
            <Time date={score.createdAt} className="font-semibold" />
            <DeviceDisplay
               hmd={getHmdName(score.device, score.legacyHmdId)}
               controllerLeft={score.device?.controllerLeft}
               controllerRight={score.device?.controllerRight}
            />
            <ScoreStats
               score={score}
               showAccuracy={leaderboard.maxScore > 0}
               showPP={ranked}
               legacyAccuracy={isLegacyAccuracyScore(score.createdAt)}
               accuracyPPContext={ppContext}
               className="flex-row gap-2 sm:ml-auto lg:items-center [&>div]:mb-0"
            />
         </div>

         {score.hasReplay && (
            <>
               <div className={cn('relative', !expanded && 'max-h-44 overflow-hidden mask-b-from-60%')} inert={!expanded}>
                  <ScoreStatsDetail scoreId={score.id} fullCombo={score.fullCombo} fcPPContext={ppContext} />
               </div>
               <Button
                  type="button"
                  variant="muted"
                  size="xs"
                  className="mx-auto cursor-pointer"
                  aria-expanded={expanded}
                  onClick={() => setExpanded(!expanded)}
               >
                  {expanded ? t('hideDetails') : t('showDetails')}
                  <ChevronDown className={cn('transition-transform', expanded && 'rotate-180')} />
               </Button>
            </>
         )}
      </div>
   );
}
