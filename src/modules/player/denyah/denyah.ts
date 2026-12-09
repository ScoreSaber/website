const DENYAH_ID = '76561198064659288';
const DENYAH_SECTIONS = 10;

export const isDenyah = (playerId: string) => playerId === DENYAH_ID;

export function computeDenyahSections(ranks: number[]) {
   const sectionSize = ranks.length / DENYAH_SECTIONS;
   const averages: number[] = [];
   for (let i = 0; i < ranks.length; i += sectionSize) {
      let sum = 0;
      for (let x = i; x < i + sectionSize; x++) {
         sum += ranks[Math.floor(x)] ?? 0;
      }
      averages.push(sum / sectionSize);
   }

   const overall = averages.reduce((sum, value) => sum + value, 0) / averages.length;

   return averages.map((value, i) => ({
      isGood: i === 0 ? value < overall : averages[i - 1] > value,
      posPercent: (i / (averages.length - 1)) * 100
   }));
}
