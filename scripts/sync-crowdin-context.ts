import ts from '@typescript/typescript6';
import { Result, TaggedError } from 'better-result';
import { z } from 'zod';

import { readdirSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { relative, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseArgs } from 'node:util';

async function main() {
   const { values: cli } = parseArgs({
      options: {
         apply: { type: 'boolean', default: false },
         out: { type: 'string' },
         remote: { type: 'boolean', default: false }
      }
   });

   const shouldApply = cli.apply;
   const shouldUseRemote = shouldApply || cli.remote;
   const outputPath = cli.out ? resolve(cli.out) : null;

   const sourceStrings = flattenMessages(messageTreeSchema.parse(JSON.parse(readFileSync(resolve('messages/en.json'), 'utf8'))));
   const usages = scanSourceFiles(resolve('src'))
      .flatMap(scanFile)
      .filter((usage) => sourceStrings.has(usage.key));
   const contexts = buildContextEntries(usages, sourceStrings);

   if (shouldUseRemote) {
      const config = readCrowdinConfig();
      const syncPlanResult = await buildCrowdinSyncPlan(contexts, config);
      if (Result.isError(syncPlanResult)) {
         console.error(syncPlanResult.error.message);
         process.exit(1);
      }

      const syncPlan = syncPlanResult.value;
      if (outputPath) {
         await writeFile(outputPath, `${JSON.stringify(syncPlan, null, 3)}\n`);
      }

      console.log(
         [
            `generated ${contexts.length} context entries`,
            `found ${syncPlan.matched} matching Crowdin strings`,
            `skipped ${syncPlan.skipped} strings that already have current context`,
            `${syncPlan.missing.length} generated keys were not found in Crowdin`,
            `${syncPlan.updates.length} strings need context updates`
         ].join('\n')
      );

      if (shouldApply) {
         const applyResult = await applyCrowdinContextUpdates(syncPlan.updates, config);
         if (Result.isError(applyResult)) {
            console.error(applyResult.error.message);
            process.exit(1);
         }

         console.log(`updated ${applyResult.value} Crowdin string contexts`);
      }
   } else if (outputPath) {
      await writeFile(outputPath, `${JSON.stringify(contexts, null, 3)}\n`);
      console.log(`wrote ${contexts.length} context entries to ${outputPath}`);
   } else {
      console.log(JSON.stringify(contexts, null, 3));
   }
}

type Viewport = 'desktop' | 'mobile';
type MessageNode = { text: string } | { children: MessageTree };
type MessageTree = Record<string, MessageNode>;

interface TranslationUsage {
   file: string;
   key: string;
   line: number;
   url: string;
   viewport: Viewport;
}

interface ContextEntry {
   context: string;
   key: string;
   source: string;
   usages: TranslationUsage[];
}

const messageNodeSchema: z.ZodType<MessageNode> = z.lazy(() =>
   z.union([z.string().transform((text) => ({ text })), messageTreeSchema.transform((children) => ({ children }))])
);
const messageTreeSchema = z.record(z.string(), messageNodeSchema);

function flattenMessages(source: MessageTree): Map<string, string> {
   const strings = new Map<string, string>();
   walk(source, []);
   return strings;

   function walk(messages: MessageTree, path: string[]) {
      for (const [key, message] of Object.entries(messages)) {
         const messagePath = [...path, key];
         if ('text' in message) strings.set(messagePath.join('.'), message.text);
         else walk(message.children, messagePath);
      }
   }
}

function scanSourceFiles(directory: string): string[] {
   return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const path = resolve(directory, entry.name);
      if (entry.isDirectory()) return scanSourceFiles(path);
      if (!entry.isFile() || (!path.endsWith('.ts') && !path.endsWith('.tsx'))) return [];
      if (path.endsWith('routeTree.gen.ts')) return [];
      return [path];
   });
}

const skippedPathParts = ['/dialog', '/popover', '/hover-card', '/omni-search'];
const skippedJsxPrefixes = ['Dialog', 'Popover', 'Sheet', 'DropdownMenu', 'Command', 'AlertDialog', 'Tooltip'];
const skippedJsxNames = new Set(['ConfirmDialog']);
const skippedJsxAttributes = new Set(['alt', 'title']);
const skippedKeyParts = ['dialog', 'popover', 'modal', 'tooltip', 'error', 'failed', 'notfound'];

function scanFile(file: string): TranslationUsage[] {
   const repoPath = relative(process.cwd(), file).replaceAll('\\', '/');
   if (skippedPathParts.some((part) => repoPath.includes(part))) return [];

   const content = readFileSync(file, 'utf8');
   const sourceFile = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
   const translators = new Map<string, string>();
   const fileUsages: TranslationUsage[] = [];

   visit(sourceFile);
   return fileUsages;

   function visit(node: ts.Node) {
      if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer && ts.isCallExpression(node.initializer)) {
         const call = node.initializer;
         const namespace = call.arguments[0];

         if (ts.isIdentifier(call.expression) && call.expression.text === 'useTranslations') {
            translators.set(node.name.text, namespace && ts.isStringLiteral(namespace) ? namespace.text : '');
         }
      }

      if (ts.isCallExpression(node) && !isInsideSkippedContext(node)) {
         const translator = getTranslatorName(node.expression);
         const namespace = translator ? translators.get(translator) : undefined;
         const keyArg = node.arguments[0];

         if (namespace !== undefined && keyArg && ts.isStringLiteral(keyArg)) {
            const key = namespace ? `${namespace}.${keyArg.text}` : keyArg.text;

            if (!isSkippedKey(key)) {
               const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
               const viewport: Viewport = repoPath.includes('/mobile-') ? 'mobile' : 'desktop';

               fileUsages.push({
                  file: repoPath,
                  key,
                  line: line + 1,
                  url: buildContextUrl(repoPath, key, viewport),
                  viewport
               });
            }
         }
      }

      ts.forEachChild(node, visit);
   }
}

function isInsideSkippedContext(node: ts.Node): boolean {
   let current: ts.Node | undefined = node;
   while (current) {
      const tagName = ts.isJsxElement(current)
         ? getJsxTagName(current.openingElement.tagName)
         : ts.isJsxSelfClosingElement(current)
           ? getJsxTagName(current.tagName)
           : '';
      if (tagName && (skippedJsxNames.has(tagName) || skippedJsxPrefixes.some((prefix) => tagName.startsWith(prefix)))) return true;
      if (ts.isJsxAttribute(current) && ts.isIdentifier(current.name) && skippedJsxAttributes.has(current.name.text)) return true;
      if (ts.isCallExpression(current) && isToastExpression(current.expression)) return true;
      current = current.parent;
   }

   return false;
}

function getJsxTagName(tagName: ts.JsxTagNameExpression): string {
   if (ts.isIdentifier(tagName)) return tagName.text;
   if (ts.isPropertyAccessExpression(tagName)) return tagName.name.text;
   return '';
}

function isToastExpression(expression: ts.Expression): boolean {
   let current = expression;
   while (ts.isPropertyAccessExpression(current)) {
      current = current.expression;
   }

   return ts.isIdentifier(current) && current.text === 'toast';
}

function getTranslatorName(expression: ts.Expression): string | null {
   if (ts.isIdentifier(expression)) return expression.text;
   if (!ts.isPropertyAccessExpression(expression) || !ts.isIdentifier(expression.expression)) return null;

   return ['rich', 'markup', 'raw'].includes(expression.name.text) ? expression.expression.text : null;
}

function isSkippedKey(key: string): boolean {
   const lowerKey = key.toLowerCase();
   return lowerKey.startsWith('legal.consent.') || skippedKeyParts.some((part) => lowerKey.includes(part));
}

const siteUrl = 'https://scoresaber.com';
const routeRules: Array<[string[], string]> = [
   [['/routes/legal/privacy', 'legal/privacy'], `${siteUrl}/legal/privacy`],
   [['/routes/legal/cookies'], `${siteUrl}/legal/cookies-policy`],
   [['/routes/legal/copyright'], `${siteUrl}/legal/copyright`],
   [['/routes/team', '/modules/team/'], `${siteUrl}/team`],
   [['/routes/quest', '/modules/quest/'], `${siteUrl}/quest`],
   [['/routes/login', '/modules/auth/'], `${siteUrl}/login`],
   [['/routes/settings/connections', '/modules/settings/sections/connections'], `${siteUrl}/settings/connections`],
   [['/routes/settings/perks/replays'], `${siteUrl}/settings/perks/replays`],
   [['/routes/settings/perks', '/modules/settings/'], `${siteUrl}/settings/account`],
   [['/routes/rankings', '/modules/rankings/'], `${siteUrl}/rankings`],
   [['/routes/ranking/', '/modules/rank-requests/'], `${siteUrl}/ranking/requests`],
   [['/routes/u/', '/modules/player/'], `${siteUrl}/u/76561198283584459`],
   [['/routes/map/', '/modules/maps/detail/', '/modules/songs/', '/shared/components/comments/'], `${siteUrl}/map/13935`]
];

function buildContextUrl(file: string, key: string, viewport: Viewport): string {
   const route = routeRules.find(([parts]) => parts.some((part) => file.includes(part)))?.[1] ?? `${siteUrl}/maps?verified=true`;
   const url = new URL(route);
   url.searchParams.set('ssctx', key);
   if (viewport === 'mobile') url.searchParams.set('ssctxViewport', 'mobile');
   return url.toString();
}

function buildContextEntries(allUsages: TranslationUsage[], strings: Map<string, string>): ContextEntry[] {
   return [...Map.groupBy(allUsages, (usage) => usage.key).entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, usagesForKey]): ContextEntry => {
         const source = strings.get(key) ?? '';
         const uniqueUsages = uniqueBy(usagesForKey, (usage) => `${usage.file}:${usage.line}:${usage.url}`);
         const uniqueUrls = uniqueBy(uniqueUsages, (usage) => `${usage.viewport}:${usage.url}`);
         const context = [
            'Used on:',
            ...uniqueUrls.map((usage) => `- ${usage.url}${usage.viewport === 'mobile' ? ' (mobile viewport)' : ''}`),
            '',
            'Source files:',
            ...uniqueUsages.map((usage) => `- ${usage.file}:${usage.line}`),
            '',
            `Source text: ${source}`
         ].join('\n');

         return {
            key,
            source,
            context,
            usages: uniqueUsages
         };
      });
}

function uniqueBy<T>(items: T[], getKey: (item: T) => string): T[] {
   const seen = new Set<string>();
   return items.filter((item) => {
      const key = getKey(item);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
   });
}

class CrowdinRequestError extends TaggedError('CrowdinRequestError')<{
   message: string;
   status: number | null;
   cause: unknown;
}> {}

interface ContextUpdate {
   currentContext: string;
   key: string;
   nextContext: string;
   source: string;
   stringId: number;
}

interface CrowdinSyncPlan {
   matched: number;
   missing: string[];
   skipped: number;
   updates: ContextUpdate[];
}

const crowdinStringSchema = z.object({
   context: z.string().nullable().optional(),
   id: z.number(),
   identifier: z.string().nullable().optional()
});
const crowdinListResponseSchema = z.object({
   data: z.array(z.object({ data: crowdinStringSchema })),
   pagination: z.object({
      limit: z.number(),
      offset: z.number(),
      total: z.number().optional()
   })
});

type CrowdinString = z.infer<typeof crowdinStringSchema>;
type CrowdinConfig = ReturnType<typeof readCrowdinConfig>;

function readCrowdinConfig() {
   const missingEnvNames = ['CROWDIN_PROJECT_ID', 'CROWDIN_PERSONAL_TOKEN'].filter((name) => !process.env[name]);
   if (missingEnvNames.length > 0) {
      console.error(`${missingEnvNames.join(', ')} required for remote Crowdin context sync`);
      process.exit(1);
   }

   return {
      apiBaseUrl: process.env.CROWDIN_API_BASE_URL ?? 'https://api.crowdin.com/api/v2',
      applyBatchDelayMs: readIntegerEnv('CROWDIN_APPLY_BATCH_DELAY_MS', 250, 0),
      applyConcurrency: readIntegerEnv('CROWDIN_APPLY_CONCURRENCY', 4, 1),
      listPageSize: readIntegerEnv('CROWDIN_LIST_PAGE_SIZE', 500, 1),
      maxAttempts: readIntegerEnv('CROWDIN_MAX_ATTEMPTS', 4, 1),
      personalToken: process.env.CROWDIN_PERSONAL_TOKEN ?? '',
      progressEvery: readIntegerEnv('CROWDIN_PROGRESS_EVERY', 25, 1),
      projectId: process.env.CROWDIN_PROJECT_ID ?? '',
      requestTimeoutMs: readIntegerEnv('CROWDIN_REQUEST_TIMEOUT_MS', 30000, 1000),
      retryBaseDelayMs: readIntegerEnv('CROWDIN_RETRY_BASE_DELAY_MS', 1000, 0)
   };
}

function readIntegerEnv(name: string, fallback: number, min: number): number {
   const value = Number.parseInt(process.env[name] ?? '', 10);
   return value >= min ? value : fallback;
}

async function buildCrowdinSyncPlan(entries: ContextEntry[], config: CrowdinConfig): Promise<Result<CrowdinSyncPlan, CrowdinRequestError>> {
   const crowdinStringsResult = await listCrowdinStrings(config);
   if (Result.isError(crowdinStringsResult)) return crowdinStringsResult;

   const stringsByIdentifier = new Map(crowdinStringsResult.value.flatMap((string) => (string.identifier ? [[string.identifier, string]] : [])));
   const updates: ContextUpdate[] = [];
   const missing: string[] = [];
   let matched = 0;
   let skipped = 0;

   for (const entry of entries) {
      const string = stringsByIdentifier.get(entry.key);
      if (!string) {
         missing.push(entry.key);
         continue;
      }

      matched += 1;

      const currentContext = string.context ?? '';
      const nextContext = buildNextContext(currentContext, entry.context);
      if (!nextContext) {
         skipped += 1;
         continue;
      }

      updates.push({
         currentContext,
         key: entry.key,
         nextContext,
         source: entry.source,
         stringId: string.id
      });
   }

   return Result.ok({ matched, missing, skipped, updates });
}

async function listCrowdinStrings(config: CrowdinConfig): Promise<Result<CrowdinString[], CrowdinRequestError>> {
   const strings: CrowdinString[] = [];
   let offset = 0;
   const limit = config.listPageSize;

   console.log(`listing Crowdin strings with page size ${limit}`);

   while (true) {
      const url = new URL(`${config.apiBaseUrl}/projects/${config.projectId}/strings`);
      url.searchParams.set('limit', String(limit));
      url.searchParams.set('offset', String(offset));

      const responseResult = await crowdinRequest(url, { method: 'GET' }, config);
      if (Result.isError(responseResult)) return responseResult;

      const parsedResult = await Result.tryPromise({
         try: async () => crowdinListResponseSchema.parse(await responseResult.value.json()),
         catch: (cause) =>
            new CrowdinRequestError({
               message: `Crowdin request failed: ${cause instanceof Error ? cause.message : String(cause)}`,
               status: responseResult.value.status,
               cause
            })
      });
      if (Result.isError(parsedResult)) return parsedResult;

      const page = parsedResult.value.data.map((entry) => entry.data);
      const total = parsedResult.value.pagination.total;
      strings.push(...page);
      console.log(`listed ${total ? `${strings.length}/${total}` : strings.length} Crowdin strings`);

      offset += parsedResult.value.pagination.limit;
      if (total ? offset >= total : page.length < limit) return Result.ok(strings);
   }
}

const contextBlockStart = '[scoresaber-context:start]';
const contextBlockEnd = '[scoresaber-context:end]';

function buildNextContext(currentContext: string, generatedContext: string): string | null {
   const managedBlock = `${contextBlockStart}\n${generatedContext}\n${contextBlockEnd}`;
   const trimmedContext = currentContext.trim();

   if (trimmedContext === managedBlock || trimmedContext.includes(generatedContext)) return null;

   const blockStart = currentContext.indexOf(contextBlockStart);
   const blockEnd = currentContext.indexOf(contextBlockEnd);

   if (blockStart !== -1 && blockEnd !== -1 && blockEnd > blockStart) {
      const before = currentContext.slice(0, blockStart).trimEnd();
      const after = currentContext.slice(blockEnd + contextBlockEnd.length).trimStart();
      const nextContext = [before, managedBlock, after].filter(Boolean).join('\n\n');
      return nextContext === currentContext ? null : nextContext;
   }

   return trimmedContext ? `${currentContext.trimEnd()}\n\n${managedBlock}` : managedBlock;
}

async function applyCrowdinContextUpdates(updates: ContextUpdate[], config: CrowdinConfig): Promise<Result<number, CrowdinRequestError>> {
   if (updates.length === 0) return Result.ok(0);

   console.log(`applying ${updates.length} Crowdin context updates with concurrency ${config.applyConcurrency}`);

   let completed = 0;

   for (let index = 0; index < updates.length; index += config.applyConcurrency) {
      const batch = updates.slice(index, index + config.applyConcurrency);
      const results = await Promise.all(
         batch.map(async (update) => {
            const result = await crowdinRequest(
               `${config.apiBaseUrl}/projects/${config.projectId}/strings/${update.stringId}`,
               {
                  method: 'PATCH',
                  body: JSON.stringify([
                     {
                        op: 'replace',
                        path: '/context',
                        value: update.nextContext
                     }
                  ])
               },
               config
            );
            if (Result.isOk(result)) await result.value.body?.cancel();

            completed += 1;
            if (completed === 1 || completed === updates.length || completed % config.progressEvery === 0) {
               console.log(`processed ${completed}/${updates.length} Crowdin string context updates`);
            }

            return result;
         })
      );

      const failed = results.find(Result.isError);
      if (failed) return failed;

      if (index + config.applyConcurrency < updates.length && config.applyBatchDelayMs > 0) {
         await sleep(config.applyBatchDelayMs);
      }
   }

   return Result.ok(updates.length);
}

async function crowdinRequest(url: string | URL, init: RequestInit, config: CrowdinConfig): Promise<Result<Response, CrowdinRequestError>> {
   for (let attempt = 1; attempt <= config.maxAttempts; attempt += 1) {
      const responseResult = await Result.tryPromise({
         try: () =>
            fetch(url, {
               ...init,
               signal: AbortSignal.timeout(config.requestTimeoutMs),
               headers: {
                  Authorization: `Bearer ${config.personalToken}`,
                  'Content-Type': 'application/json'
               }
            }),
         catch: (cause) =>
            new CrowdinRequestError({
               message: `Crowdin request failed: ${cause instanceof Error ? cause.message : String(cause)}`,
               status: null,
               cause
            })
      });
      if (Result.isError(responseResult)) return responseResult;

      const response = responseResult.value;
      if (response.ok) return Result.ok(response);

      if ((response.status === 429 || response.status >= 500) && attempt < config.maxAttempts) {
         const retryDelayMs = getCrowdinRetryDelayMs(response, attempt, config.retryBaseDelayMs);
         console.warn(
            `Crowdin request returned ${response.status} ${response.statusText}; retrying in ${retryDelayMs}ms (${attempt}/${config.maxAttempts})`
         );
         await response.body?.cancel();
         await sleep(retryDelayMs);
         continue;
      }

      const body = Result.unwrapOr(await Result.tryPromise(() => response.text()), '');
      return Result.err(
         new CrowdinRequestError({
            message: `Crowdin request failed with ${response.status} ${response.statusText}: ${body}`,
            status: response.status,
            cause: null
         })
      );
   }

   return Result.err(new CrowdinRequestError({ message: 'Crowdin request failed: max attempts exceeded', status: null, cause: null }));
}

function getCrowdinRetryDelayMs(response: Response, attempt: number, retryBaseDelayMs: number): number {
   const retryAfter = response.headers.get('Retry-After');
   if (retryAfter) {
      const seconds = Number(retryAfter);
      if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);

      const dateMs = Date.parse(retryAfter);
      if (Number.isFinite(dateMs)) return Math.max(0, dateMs - Date.now());
   }

   return retryBaseDelayMs * 2 ** (attempt - 1);
}

await main();
