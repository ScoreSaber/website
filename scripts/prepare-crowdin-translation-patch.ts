import { z } from 'zod';

import type { Messages } from '../src/shared/i18n/messages';

import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

type MessageNode = { text: string } | { children: MessageTree };
type MessageTree = Record<string, MessageNode>;

const messageNodeSchema: z.ZodType<MessageNode> = z.lazy(() =>
   z.union([z.string().transform((text) => ({ text })), messageTreeSchema.transform((children) => ({ children }))])
);
const messageTreeSchema = z.record(z.string(), messageNodeSchema);

const {
   values: { base: baseRef, head: headRef, out }
} = parseArgs({
   options: {
      base: { type: 'string', default: 'origin/l10n/crowdin' },
      head: { type: 'string', default: 'HEAD' },
      out: { type: 'string', default: '.crowdin-translation-patch' }
   }
});

const outputDirectory = resolve(out);
const outputDirectoryFromRoot = relative(process.cwd(), outputDirectory).replaceAll('\\', '/');
const basePathFromConfig = (relative(outputDirectory, process.cwd()) || '.').replaceAll('\\', '/');

const changedFiles = git(['diff', '--name-only', `${baseRef}..${headRef}`, '--', 'messages/*.json'])
   .split('\n')
   .filter((file) => /^messages\/(?!en\.json)[^/]+\.json$/.test(file));

rmSync(outputDirectory, { force: true, recursive: true });
mkdirSync(outputDirectory, { recursive: true });

let changedStrings = 0;
let generatedFiles = 0;

for (const file of changedFiles) {
   const baseMessages = messageTreeSchema.parse(JSON.parse(git(['show', `${baseRef}:${file}`])));
   const headMessages = messageTreeSchema.parse(JSON.parse(git(['show', `${headRef}:${file}`])));
   const { count, messages } = collectChangedStrings(baseMessages, headMessages);

   if (count === 0) continue;

   const outputPath = join(outputDirectory, file);
   mkdirSync(dirname(outputPath), { recursive: true });
   writeFileSync(outputPath, `${JSON.stringify(messages, null, 3)}\n`);

   generatedFiles += 1;
   changedStrings += count;
   console.log(`prepared ${count} changed strings for ${file}`);
}

if (generatedFiles > 0) {
   writeFileSync(
      join(outputDirectory, 'crowdin.yml'),
      [
         'project_id_env: CROWDIN_PROJECT_ID',
         'api_token_env: CROWDIN_PERSONAL_TOKEN',
         `base_path: ${basePathFromConfig}`,
         'preserve_hierarchy: true',
         '',
         'files:',
         '   - source: /messages/en.json',
         `     translation: /${outputDirectoryFromRoot}/messages/%locale%.json`,
         '     update_option: update_as_unapproved',
         ''
      ].join('\n')
   );
}

if (process.env.GITHUB_OUTPUT) {
   writeFileSync(
      process.env.GITHUB_OUTPUT,
      [`has_changes=${generatedFiles > 0}`, `changed_files=${generatedFiles}`, `changed_strings=${changedStrings}`, ''].join('\n'),
      { flag: 'a' }
   );
}

console.log(
   generatedFiles > 0
      ? `prepared ${changedStrings} changed strings across ${generatedFiles} translation files`
      : `no changed translation strings found between ${baseRef} and ${headRef}`
);

function git(args: string[]): string {
   const result = spawnSync('git', args, { encoding: 'utf8' });
   if (result.status === 0) return result.stdout.trimEnd();

   console.error(result.stderr);
   process.exit(result.status ?? 1);
}

interface ChangedStrings {
   count: number;
   messages: Messages;
}

function collectChangedStrings(base: MessageTree, head: MessageTree): ChangedStrings {
   let count = 0;
   const messages: Messages = {};

   for (const [key, value] of Object.entries(head)) {
      const baseEntry = base[key];
      if ('text' in value) {
         if (baseEntry && 'text' in baseEntry && baseEntry.text === value.text) continue;

         messages[key] = value.text;
         count += 1;
         continue;
      }

      const nested = collectChangedStrings(baseEntry && 'children' in baseEntry ? baseEntry.children : {}, value.children);
      if (nested.count === 0) continue;

      messages[key] = nested.messages;
      count += nested.count;
   }

   return { count, messages };
}
