import { z } from 'zod';

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const INPUT = resolve(import.meta.dirname, 'openapi.json');
const OUTPUT = resolve(import.meta.dirname, 'openapi.processed.json');

function main() {
   const spec = jsonObjectSchema.parse(JSON.parse(readFileSync(INPUT, 'utf-8')));
   const paths = jsonObjectSchema.catch({}).parse(spec.paths);

   const newPaths: JsonObject = {};
   for (const [path, rawMethods] of Object.entries(paths)) {
      const methods = jsonObjectSchema.safeParse(rawMethods);
      if (!methods.success) continue;

      const newMethods: JsonObject = {};
      for (const [method, rawDetails] of Object.entries(methods.data)) {
         const details = jsonObjectSchema.safeParse(rawDetails);
         if (!details.success) continue;

         if (!HTTP_METHODS.has(method)) {
            newMethods[method] = details.data;
            continue;
         }

         const operation = operationSchema.parse(details.data);
         if (operation.tags.some((tag) => V1_TAGS.has(tag))) continue;

         if (operation.operationId) {
            details.data.operationId = operation.operationId.replace(/_v2$/, '');
            const overrideSchema = PASSKEY_RESPONSE_SCHEMAS.get(operation.operationId);
            if (overrideSchema) replaceSuccessResponseSchema(details.data, overrideSchema);
         }

         details.data.tags = operation.tags.map((tag) => TAG_MAP.get(tag) ?? tag);
         newMethods[method] = details.data;
      }

      if (Object.keys(newMethods).length > 0) {
         newPaths[path] = newMethods;
      }
   }
   spec.paths = newPaths;

   const tags = tagArraySchema.safeParse(spec.tags);
   if (tags.success) {
      spec.tags = tags.data.flatMap((rawTag) => {
         const tag = jsonObjectSchema.safeParse(rawTag);
         if (!tag.success) return [];

         const { name } = tagSchema.parse(tag.data);
         if (!name || V1_TAGS.has(name)) return [];

         return [{ ...tag.data, name: TAG_MAP.get(name) ?? name }];
      });
   }

   writeFileSync(OUTPUT, JSON.stringify(spec));
   console.log(`✔ Preprocessed spec -> ${OUTPUT}`);
}

const HTTP_METHODS = new Set(['get', 'post', 'put', 'delete', 'patch']);
const V1_TAGS = new Set(['V1: Game', 'V1: Main']);

// Map new tag names back to the old module-name convention (singular, no spaces/colons)
const TAG_MAP = new Map([
   ['Players', 'Player'],
   ['Player Aliases', 'PlayerAlias'],
   ['Leaderboards', 'Leaderboard'],
   ['Maps', 'Map'],
   ['Authentication', 'Auth'],
   ['Scores', 'Score'],
   ['Admin: Badges', 'AdminBadge'],
   ['Admin: Leaderboards', 'AdminLeaderboard'],
   ['Admin: Permissions', 'AdminPermission'],
   ['Admin: Scores', 'AdminScore'],
   ['Admin: Users', 'AdminUser'],
   ['Admin: Versions', 'AdminVersion'],
   ['Realms', 'Realm']
]);

// looseObject({}) preserves unknown properties and key order when rewriting the OpenAPI JSON
const jsonObjectSchema = z.looseObject({});
const operationSchema = z.object({
   operationId: z.string().optional(),
   tags: z.array(z.string()).default([])
});
const tagSchema = z.object({ name: z.string().optional() });
const tagArraySchema = z.array(z.unknown());

type JsonObject = z.output<typeof jsonObjectSchema>;

const credentialDescriptorSchema = {
   type: 'object',
   properties: {
      id: { type: 'string' },
      type: { type: 'string', enum: ['public-key'] },
      transports: { type: 'array', items: { type: 'string', enum: ['ble', 'cable', 'hybrid', 'internal', 'nfc', 'smart-card', 'usb'] } }
   },
   required: ['id', 'type'],
   additionalProperties: false
};

const PASSKEY_RESPONSE_SCHEMAS = new Map<string, JsonObject>([
   [
      'PasskeyController_startAuthentication_v2',
      {
         type: 'object',
         properties: {
            sessionId: { type: 'string' },
            options: {
               type: 'object',
               properties: {
                  challenge: { type: 'string' },
                  timeout: { type: 'number' },
                  rpId: { type: 'string' },
                  allowCredentials: { type: 'array', items: credentialDescriptorSchema },
                  userVerification: { type: 'string', enum: ['discouraged', 'preferred', 'required'] },
                  hints: { type: 'array', items: { type: 'string', enum: ['hybrid', 'security-key', 'client-device'] } },
                  extensions: { type: 'object', additionalProperties: true }
               },
               required: ['challenge'],
               additionalProperties: false
            }
         },
         required: ['sessionId', 'options'],
         additionalProperties: false
      }
   ],
   [
      'PasskeyController_startRegistration_v2',
      {
         type: 'object',
         properties: {
            rp: {
               type: 'object',
               properties: { id: { type: 'string' }, name: { type: 'string' } },
               required: ['name'],
               additionalProperties: false
            },
            user: {
               type: 'object',
               properties: { id: { type: 'string' }, name: { type: 'string' }, displayName: { type: 'string' } },
               required: ['id', 'name', 'displayName'],
               additionalProperties: false
            },
            challenge: { type: 'string' },
            pubKeyCredParams: {
               type: 'array',
               items: {
                  type: 'object',
                  properties: { alg: { type: 'integer' }, type: { type: 'string', enum: ['public-key'] } },
                  required: ['alg', 'type'],
                  additionalProperties: false
               }
            },
            timeout: { type: 'number' },
            excludeCredentials: { type: 'array', items: credentialDescriptorSchema },
            authenticatorSelection: {
               type: 'object',
               properties: {
                  authenticatorAttachment: { type: 'string', enum: ['cross-platform', 'platform'] },
                  residentKey: { type: 'string', enum: ['discouraged', 'preferred', 'required'] },
                  requireResidentKey: { type: 'boolean' },
                  userVerification: { type: 'string', enum: ['discouraged', 'preferred', 'required'] }
               },
               additionalProperties: false
            },
            hints: { type: 'array', items: { type: 'string', enum: ['hybrid', 'security-key', 'client-device'] } },
            attestation: { type: 'string', enum: ['direct', 'enterprise', 'indirect', 'none'] },
            attestationFormats: {
               type: 'array',
               items: { type: 'string', enum: ['fido-u2f', 'packed', 'android-safetynet', 'android-key', 'tpm', 'apple', 'none'] }
            },
            extensions: { type: 'object', additionalProperties: true }
         },
         required: ['rp', 'user', 'challenge', 'pubKeyCredParams'],
         additionalProperties: false
      }
   ]
]);

function replaceSuccessResponseSchema(operation: JsonObject, schema: JsonObject) {
   const responses = jsonObjectSchema.parse(operation.responses);
   const response = jsonObjectSchema.parse(responses['200']);
   const content = jsonObjectSchema.parse(response.content);
   const jsonContent = jsonObjectSchema.parse(content['application/json']);

   operation.responses = {
      ...responses,
      '200': {
         ...response,
         content: {
            ...content,
            'application/json': { ...jsonContent, schema }
         }
      }
   };
}

main();
