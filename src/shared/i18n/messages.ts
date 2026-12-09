import { z } from 'zod';

export interface Messages {
   [key: string]: string | Messages;
}

export const messagesSchema: z.ZodType<Messages> = z.lazy(() => z.record(z.string(), z.union([z.string(), messagesSchema])));

export function mergeMessages(base: Messages, override: Messages): Messages {
   const merged: Messages = {};
   for (const [key, value] of Object.entries(base)) {
      const replacement = override[key];
      if (typeof value === 'string') {
         merged[key] = typeof replacement === 'string' && replacement.trim() ? replacement : value;
         continue;
      }
      merged[key] = mergeMessages(value, replacement && typeof replacement !== 'string' ? replacement : {});
   }
   return merged;
}

export function flattenMessages(messages: Messages, prefix = '', result = new Map<string, string>()): Map<string, string> {
   for (const [key, value] of Object.entries(messages)) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (typeof value === 'string') {
         result.set(path, value);
      } else {
         flattenMessages(value, path, result);
      }
   }
   return result;
}
