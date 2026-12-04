import type { SlicedMap } from '@/modules/sliced/sliced-schema';

export const toneClass = {
   scoresaber: 'tone-scoresaber',
   easy: 'tone-easy',
   normal: 'tone-normal',
   hard: 'tone-hard',
   expert: 'tone-expert',
   expertPlus: 'tone-expert-plus',
   pp: 'tone-pp'
};

export type Tone = keyof typeof toneClass;

export const DIFFICULTY_TONES: { difficulty: SlicedMap['difficulty']; tone: Tone; badge: string }[] = [
   { difficulty: 1, tone: 'easy', badge: 'bg-difficulty-easy' },
   { difficulty: 3, tone: 'normal', badge: 'bg-difficulty-normal' },
   { difficulty: 5, tone: 'hard', badge: 'bg-difficulty-hard' },
   { difficulty: 7, tone: 'expert', badge: 'bg-difficulty-expert' },
   { difficulty: 9, tone: 'expertPlus', badge: 'bg-difficulty-expert-plus' }
];
