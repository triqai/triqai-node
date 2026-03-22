# Contributing to the Triqai Node.js SDK

Thank you for considering contributing to the Triqai SDK! This guide covers the development workflow, conventions, and release process.

## Development Setup

### Prerequisites

- Node.js 18+
- npm 9+

### Getting Started

```bash
git clone https://github.com/triqai/triqai-node.git
cd triqai-node
npm install
```

### Commands

| Command | Description |
| --- | --- |
| `npm run build` | Build ESM + CJS output with tsup |
| `npm test` | Run unit tests with Vitest |
| `npm run test:watch` | Run tests in watch mode |
| `npm run typecheck` | TypeScript type checking |
| `npm run generate` | Regenerate types from OpenAPI spec |

## Project Structure

```
src/
  index.ts              # Barrel exports
  client.ts             # Main Triqai class (wires resources)
  http-client.ts        # Low-level HTTP with retry/error mapping
  errors.ts             # TriqaiError class hierarchy
  pagination.ts         # Page<T> and async iterator
  types/
    generated.ts        # Auto-generated from openapi-typescript (DO NOT EDIT)
    index.ts            # Re-exports + hand-crafted convenience types
  resources/
    transactions.ts     # Transactions resource
    categories.ts       # Categories resource
    merchants.ts        # Merchants resource
    locations.ts        # Locations resource
    intermediaries.ts   # Intermediaries resource
    issue-reports.ts    # Issue Reports resource
scripts/
  generate-types.mjs    # OpenAPI spec sync + type generation
__tests__/              # Unit tests (mirrors src/ structure)
```

## Adding a New API Endpoint

1. **Update the OpenAPI spec** in this SDK repo (`openapi-public.yaml`).

2. **Regenerate types**:
   ```bash
   npm run generate
   ```

3. **Add convenience type aliases** in `src/types/index.ts` for any new schemas.

4. **Add or update the resource class** in `src/resources/`. Follow the existing patterns:
   - Methods return unwrapped data (not the raw `{ success, data, meta }` envelope)
   - Use `Page<T>` for paginated endpoints
   - Add JSDoc with `@example` blocks

5. **Wire it up** in `src/client.ts` if it's a new resource.

6. **Export** any new types/classes from `src/index.ts`.

7. **Write tests** in `__tests__/` that mock `globalThis.fetch`.

8. **Update README.md** with usage examples.

## Type Generation

Types are generated from the OpenAPI specification using [`openapi-typescript`](https://github.com/openapi-ts/openapi-typescript):

```bash
npm run generate
```

This does two things:
1. Uses the local `openapi-public.yaml` in the project root
2. Runs `openapi-typescript` to produce `src/types/generated.ts`

To refresh directly from the live API spec:

```bash
npm run generate:from-api
```

**Never edit `src/types/generated.ts` by hand.** If you need custom types, add them to `src/types/index.ts`.

## Testing

Tests use [Vitest](https://vitest.dev/) and mock `globalThis.fetch` to avoid real HTTP calls:

```typescript
function mockFetch(status: number, body: unknown) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    headers: new Headers(),
  });
}

it("handles the response", async () => {
  globalThis.fetch = mockFetch(200, { success: true, data: { ... } });
  const client = new Triqai("triq_test_key");
  const result = await client.someResource.someMethod();
  expect(result).toEqual({ ... });
});
```

## Code Style

- TypeScript strict mode
- No runtime dependencies (native `fetch` only)
- JSDoc on all public methods with `@param`, `@returns`, and `@example`
- Errors extend `TriqaiError`; error mapping lives in `http-client.ts`

## Versioning

This project follows [Semantic Versioning](https://semver.org/):

- **PATCH**: Bug fixes, documentation updates
- **MINOR**: New features, new API endpoints (backward-compatible)
- **MAJOR**: Breaking changes to the SDK interface

## Release Process

1. Update `CHANGELOG.md` with the new version entry
2. Bump version in `package.json`
3. Run the full check: `npm run typecheck && npm test && npm run build`
4. Create a git tag: `git tag v0.1.0`
5. Publish: `npm publish`

## CI (Future)

The repository will include GitHub Actions for:
- Linting and type checking on every PR
- Running tests on Node 18, 20, and 22
- Automated npm publishing on tag push

## Questions?

Open an issue on [GitHub](https://github.com/triqai/triqai-node/issues) or contact us at [hello@triqai.com](mailto:hello@triqai.com).
