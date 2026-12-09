import { notFound } from '@tanstack/react-router';
import { Result } from 'better-result';
import { z } from 'zod';

import { PLAYER_CONTROLLER_GET_PLAYER_SCORES_SORT } from '@/shared/api/generated/ApiParams';

export function searchParam<TSchema extends z.ZodType>(schema: TSchema) {
   return z.preprocess((value) => {
      const selected: unknown = Array.isArray(value) ? value[0] : value;
      return selected;
   }, schema);
}

export const optionalSearchParamString = searchParam(z.string().optional());

export function optionalSearchParamEnum<TValues extends readonly [string, ...string[]]>(values: TValues) {
   return searchParam(z.enum(values).optional().catch(undefined));
}

export const isNumber = z.union([z.number(), z.string().trim().min(1).transform(Number).pipe(z.number())]);

const emptyPageValue = z.union([z.null(), z.string().trim().max(0)]).transform(() => 1);

export const isPageNumber = z
   .union([emptyPageValue, z.number().int(), z.string().trim().min(1).transform(Number).pipe(z.number().int())])
   .default(1)
   .transform((n) => Math.max(1, n));

export const isPlayerId = z.preprocess(
   (val) =>
      Result.unwrapOr(
         Result.try(() => BigInt(String(val))),
         val
      ),
   z.bigint()
);

// mirrors backend vanity rules: 3-32 chars, [a-z0-9-], no edge hyphens, must contain a letter
export const isVanitySlug = z.string().regex(/^(?=.*[a-z])[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/);

export function toInt64PathParam(value: string | number | bigint): string {
   const result = isPlayerId.safeParse(value);
   if (!result.success) {
      throw new Error('invalid int64 path param');
   }

   return result.data.toString();
}

export const ScoreEnum = z.enum(PLAYER_CONTROLLER_GET_PLAYER_SCORES_SORT);

export function requestOrNotFound<Output>(result: z.ZodSafeParseResult<Output>): Output {
   if (result.success) {
      return result.data;
   }
   throw notFound();
}
