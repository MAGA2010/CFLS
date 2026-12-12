import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import openapiTS, { astToString } from 'openapi-typescript'
import { parse } from 'yaml'

// Generates src/api/generated.ts from the frozen contract at
// packages/contracts/openapi.yaml. Never hand-edit the output: change the
// contract, then run `pnpm generate:types` in apps/admin.
const source = process.argv[2] ?? fileURLToPath(new URL('../../../packages/contracts/openapi.yaml', import.meta.url))
const output = new URL('../src/api/generated.ts', import.meta.url)
const spec = parse(await readFile(source, 'utf8'))

// The contract expresses the five content transitions as
// `post: { $ref: '#/components/pathItems/X' }`, where X is a whole Path Item.
// A Path Item is not an Operation, so flatten it before generating types.
const METHODS = ['get', 'post', 'patch', 'put', 'delete']
for (const item of Object.values(spec.paths ?? {})) {
  for (const method of METHODS) {
    const operation = item?.[method]
    const ref = operation?.$ref
    if (typeof ref !== 'string' || !ref.startsWith('#/components/pathItems/')) continue
    const name = ref.split('/').pop()
    const target = spec.components?.pathItems?.[name]
    if (!target) throw new Error(`Missing path item: ${ref}`)
    item[method] = target[method]
  }
}
// Once flattened the reusable path items are unreferenced; leaving them in place
// makes openapi-typescript emit the same operationId twice.
if (spec.components?.pathItems) delete spec.components.pathItems

const types = astToString(await openapiTS(spec, { alphabetize: true }))
await writeFile(
  output,
  [
    '// Generated from packages/contracts/openapi.yaml by tools/generate-types.mjs.',
    '// Do not edit by hand. Change the contract, then run `pnpm generate:types`.',
    types.trimEnd(),
    '',
  ].join('\n'),
)
console.log(`Generated src/api/generated.ts from ${source}`)
