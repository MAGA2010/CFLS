// Generates packages/contracts/generated.ts — the FULL API surface — from
// packages/contracts/openapi.yaml. B (miniapp) and C (admin) can import these
// types directly; each app may additionally project a subset (see
// apps/miniapp/tools/generate-contract.mjs and apps/admin/tools/generate-types.mjs).
//
// Never hand-edit generated.ts. Change openapi.yaml, then run `pnpm generate:types`
// from the repository root.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import openapiTS, { astToString } from 'openapi-typescript';
import { parse } from 'yaml';

const here = dirname(fileURLToPath(import.meta.url));
const source = process.argv[2] ?? fileURLToPath(new URL('../openapi.yaml', import.meta.url));
const output = fileURLToPath(new URL('../generated.ts', import.meta.url));

const spec = parse(await readFile(source, 'utf8'));

// The five content transitions are expressed as
// `post: { $ref: '#/components/pathItems/X' }` (a whole Path Item, not an
// Operation). Flatten them before generating types.
const METHODS = ['get', 'post', 'patch', 'put', 'delete'];
for (const item of Object.values(spec.paths ?? {})) {
  for (const method of METHODS) {
    const operation = item?.[method];
    const ref = operation?.$ref;
    if (typeof ref !== 'string' || !ref.startsWith('#/components/pathItems/')) continue;
    const name = ref.split('/').pop();
    const target = spec.components?.pathItems?.[name];
    if (!target) throw new Error(`Missing path item: ${ref}`);
    item[method] = target[method];
  }
}
// Flattened path items are unreferenced; remove them to avoid duplicate operationIds.
if (spec.components?.pathItems) delete spec.components.pathItems;

const types = astToString(await openapiTS(spec, { alphabetize: true }));
await mkdir(dirname(output), { recursive: true });
await writeFile(
  output,
  [
    '// Generated from packages/contracts/openapi.yaml by packages/contracts/tools/generate-types.mjs.',
    '// Do not edit by hand. Change the contract, then run `pnpm generate:types`.',
    types.trimEnd(),
    '',
  ].join('\n'),
);
console.log(`Generated packages/contracts/generated.ts from ${source}`);
