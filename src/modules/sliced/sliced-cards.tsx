import { CreditCard } from '@/modules/sliced/cards/credit-card';
import { DaysCard } from '@/modules/sliced/cards/days-card';
import { EndCard } from '@/modules/sliced/cards/end-card';
import { HandsCard } from '@/modules/sliced/cards/hands-card';
import { CloseCallsCard, NearMissesCard } from '@/modules/sliced/cards/moment-card';
import { MostImprovedCard } from '@/modules/sliced/cards/most-improved-card';
import { MostPlayedCard } from '@/modules/sliced/cards/most-played-card';
import { NotesCard } from '@/modules/sliced/cards/notes-card';
import { OpeningCard } from '@/modules/sliced/cards/opening-card';
import { RankCard } from '@/modules/sliced/cards/rank-card';
import { ReceiptCard } from '@/modules/sliced/cards/receipt-card';
import { RivalCard } from '@/modules/sliced/cards/rival-card';
import { TopPlayCard } from '@/modules/sliced/cards/top-play-card';
import { TwinCard } from '@/modules/sliced/cards/twin-card';
import { TwinPickCard } from '@/modules/sliced/cards/twin-pick-card';
import { WristCard } from '@/modules/sliced/cards/wrist-card';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import type { Tone } from '@/modules/sliced/sliced-tone';

export function slicedCards(story: SlicedPlayer, { slug, endTone }: { slug: string; endTone: Tone }) {
   const { artists, mappers, wrist, hands, closeCalls, nearMisses, mostPlayed, mostImproved, rival, twin, topPlay } = story;
   const cards = [
      { id: 'opening', node: <OpeningCard story={story} /> },
      { id: 'notes', node: <NotesCard story={story} /> },
      artists && { id: 'artist', node: <CreditCard story={story} kind="artists" credits={artists} /> },
      mappers && { id: 'mapper', node: <CreditCard story={story} kind="mappers" credits={mappers} /> },
      wrist && { id: 'wrist', node: <WristCard story={story} wrist={wrist} /> },
      hands && { id: 'hands', node: <HandsCard story={story} hands={hands} /> },
      closeCalls && { id: 'close-calls', node: <CloseCallsCard story={story} slug={slug} section={closeCalls} /> },
      nearMisses && { id: 'near-misses', node: <NearMissesCard story={story} slug={slug} section={nearMisses} /> },
      story.recorded.outcomes && mostPlayed
         ? { id: 'most-played', node: <MostPlayedCard story={story} played={mostPlayed} /> }
         : mostImproved && { id: 'most-improved', node: <MostImprovedCard story={story} improved={mostImproved} /> },
      { id: 'days', node: <DaysCard story={story} /> },
      rival && { id: 'rival', node: <RivalCard story={story} rival={rival} /> },
      twin && { id: 'twin', node: <TwinCard story={story} twin={twin} /> },
      twin?.pick ? { id: 'twin-pick', node: <TwinPickCard story={story} pick={twin.pick} /> } : null,
      topPlay && { id: 'top-play', node: <TopPlayCard story={story} topPlay={topPlay} /> },
      { id: 'rank', node: <RankCard story={story} /> },
      { id: 'receipt', node: <ReceiptCard story={story} slug={slug} /> },
      { id: 'end', node: <EndCard story={story} slug={slug} tone={endTone} /> }
   ];
   return cards.filter((card) => card !== null);
}
