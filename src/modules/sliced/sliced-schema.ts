import { z } from 'zod';

const SLICED_SCHEMA_VERSION = 1;

const count = z.number().int().nonnegative();
const fraction = z.number().min(0).max(1);
const seconds = z.number().nonnegative();
const top = z.number().gt(0).max(100);

const slicedMapSchema = z.strictObject({
   leaderboardId: z.number().int().positive(),
   hash: z.string().min(1).max(40),
   songName: z.string(),
   songSubName: z.string(),
   songAuthorName: z.string(),
   levelAuthorName: z.string(),
   difficulty: z.union([z.literal(1), z.literal(3), z.literal(5), z.literal(7), z.literal(9)]),
   characteristic: z.string(),
   stars: z.number().nonnegative().nullable()
});

const slicedPlayerRefSchema = z.strictObject({
   id: z.string().regex(/^\d+$/),
   name: z.string(),
   country: z.string().regex(/^([A-Z]{2})?$/),
   avatar: z.url(),
   rank: z.number().int().positive().nullable()
});

const rankedStatSchema = z.strictObject({ value: z.number().nonnegative(), top: top.nullable() });

const creditSchema = z.strictObject({
   name: z.string().min(1),
   plays: count,
   weightedPP: z.number().positive(),
   share: fraction
});

const slicedTwinTraitSchema = z.enum([
   'speed',
   'stamina',
   'tech',
   'movement',
   'precision',
   'fastStreams',
   'jumpSpeed',
   'wideSwings',
   'awkwardAngles',
   'crossovers',
   'crouchWalls',
   'inlineStreams',
   'length'
]);

export const slicedPlayerSchema = z.strictObject({
   schemaVersion: z.literal(SLICED_SCHEMA_VERSION),
   year: z.number().int(),
   from: z.iso.datetime(),
   to: z.iso.datetime(),
   player: slicedPlayerRefSchema.extend({ vanity: z.string().nullable() }),
   recorded: z.strictObject({ outcomes: z.boolean(), pauses: z.boolean(), walls: z.boolean() }),
   coverage: z.strictObject({ plays: count, replays: count }),
   provisional: z.strictObject({ population: z.boolean(), replays: z.boolean() }),
   firstPlay: z.strictObject({ map: slicedMapSchema, at: z.iso.datetime() }),
   notes: z.strictObject({
      cut: rankedStatSchema,
      timePlayedSeconds: seconds,
      timePlayedIsFloor: z.boolean(),
      saberDistanceMetres: z.number().nonnegative().nullable(),
      fastestSwingMetresPerSecond: z.number().nonnegative().nullable()
   }),
   artists: z.array(creditSchema).min(1).max(5).nullable(),
   mappers: z
      .array(creditSchema.extend({ maps: count }))
      .min(1)
      .max(5)
      .nullable(),
   wrist: z
      .strictObject({
         share: fraction,
         rankAverageShare: fraction.nullable(),
         handTravelMetres: z.number().nonnegative(),
         wristDegrees: z.number().nonnegative()
      })
      .nullable(),
   hands: z
      .strictObject({
         left: fraction,
         right: fraction,
         grid: z.array(z.number().min(0).max(115).nullable()).length(12)
      })
      .nullable(),
   closeCalls: z
      .strictObject({
         marginDegrees: z.number().positive(),
         good: count,
         closest: z
            .array(
               z.strictObject({
                  scoreId: z.number().int().positive(),
                  map: slicedMapSchema,
                  songTimeSeconds: seconds,
                  deviationDegrees: z.number().nonnegative(),
                  limitDegrees: z.number().positive(),
                  ppLost: z.number().nonnegative(),
                  netPPLost: z.number().nonnegative()
               })
            )
            .min(1)
            .max(50)
      })
      .nullable(),
   nearMisses: z
      .strictObject({
         secondsLate: z.number().positive(),
         cutScoreUnder: z.number().int().positive(),
         count,
         netPPAtStake: z.number().nonnegative(),
         latest: z
            .array(
               z.strictObject({
                  scoreId: z.number().int().positive(),
                  map: slicedMapSchema,
                  songTimeSeconds: seconds,
                  secondsLate: z.number().positive(),
                  cutScore: z.number().int().min(0).max(115),
                  ppLost: z.number().nonnegative(),
                  netPPLost: z.number().nonnegative()
               })
            )
            .min(1)
            .max(50)
      })
      .nullable(),
   mostPlayed: z
      .strictObject({
         map: slicedMapSchema,
         runs: count,
         clears: count,
         fails: count,
         restarts: count,
         quits: count,
         durationSeconds: seconds,
         endings: z.array(count).min(1)
      })
      .nullable(),
   mostImproved: z
      .strictObject({
         map: slicedMapSchema,
         accuracies: z.array(fraction).min(2),
         ppGained: z.number()
      })
      .nullable(),
   topMap: slicedMapSchema,
   days: z.strictObject({
      plays: z.array(count).min(1).max(366),
      playsByHourUtc: z.array(count).length(24),
      longestSessionSeconds: seconds,
      longestStreakDays: count
   }),
   rival: z
      .strictObject({
         player: slicedPlayerRefSchema,
         snipedYou: count,
         snipedBack: count,
         mostContested: z.strictObject({ map: slicedMapSchema, leadChanges: count })
      })
      .nullable(),
   twin: z
      .strictObject({
         player: slicedPlayerRefSchema.extend({ headset: z.string().nullable(), since: z.number().int() }),
         match: fraction,
         traits: z.array(slicedTwinTraitSchema).min(1),
         you: z.array(fraction).min(1),
         them: z.array(fraction).min(1),
         pick: z
            .strictObject({
               map: slicedMapSchema,
               theirAccuracy: fraction,
               theirPP: z.number().nonnegative(),
               estimateAccuracy: fraction,
               estimatePP: z.number().nonnegative()
            })
            .nullable()
      })
      .nullable(),
   topPlay: z
      .strictObject({
         map: slicedMapSchema,
         scoreId: z.number().int().positive(),
         pp: z.number().nonnegative(),
         accuracy: fraction,
         rank: z.number().int().positive(),
         peers: count,
         peersBeaten: count
      })
      .nullable(),
   rank: z.strictObject({
      start: z.number().int().positive().nullable(),
      startAt: z.iso.datetime().nullable(),
      end: z.number().int().positive().nullable(),
      countryStart: z.number().int().positive().nullable(),
      countryEnd: z.number().int().positive().nullable(),
      monthly: z.array(z.number().int().positive().nullable()).max(12),
      netPP: z.number(),
      bestMonth: z.number().int().min(1).max(12).nullable()
   }),
   receipt: z.strictObject({
      missRate: rankedStatSchema,
      badCutRate: rankedStatSchema,
      bombsHit: rankedStatSchema.nullable(),
      wallsHit: rankedStatSchema.nullable(),
      pauses: rankedStatSchema.nullable(),
      timePausedSeconds: rankedStatSchema.nullable(),
      longestPauseSeconds: rankedStatSchema.nullable(),
      restarts: rankedStatSchema.nullable(),
      quits: rankedStatSchema.nullable(),
      fullCombos: rankedStatSchema,
      max115Streak: rankedStatSchema.nullable()
   })
});

export const slicedMetaSchema = z.strictObject({
   schemaVersion: z.literal(SLICED_SCHEMA_VERSION),
   year: z.number().int(),
   from: z.iso.datetime(),
   to: z.iso.datetime(),
   generatedAt: z.iso.datetime(),
   minimumPlays: count,
   naming: z.enum(['named', 'mutual']),
   players: count,
   provisional: z.strictObject({ population: z.boolean(), replays: z.boolean() })
});

export const slicedYearsSchema = z.strictObject({ years: z.array(z.number().int()).min(1) });

export type SlicedMap = z.infer<typeof slicedMapSchema>;
export type SlicedPlayer = z.infer<typeof slicedPlayerSchema>;
