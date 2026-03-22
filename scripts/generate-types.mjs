#!/usr/bin/env node

/**
 * Type generation script for the Triqai SDK.
 *
 * Uses local openapi-public.yaml by default.
 * Use --from-api to refresh from the live API spec.
 *
 * Then runs openapi-typescript to generate TypeScript types.
 */

import { execSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const sdkRoot = resolve(__dirname, "..");
const specDest = resolve(sdkRoot, "openapi-public.yaml");
const typesDir = resolve(sdkRoot, "src", "types");
const typesDest = resolve(typesDir, "generated.ts");
const fetchFromApi = process.argv.includes("--from-api");
const remoteSpecUrl =
  process.env.TRIQAI_OPENAPI_URL ?? "https://api.triqai.com/openapi-public.yaml";

mkdirSync(typesDir, { recursive: true });

if (fetchFromApi) {
  console.log(`[generate-types] Fetching spec from ${remoteSpecUrl}`);
  const res = await fetch(remoteSpecUrl);
  if (!res.ok) {
    console.error(`[generate-types] Failed to fetch spec: ${res.status}`);
    process.exit(1);
  }
  writeFileSync(specDest, await res.text(), "utf8");
} else if (existsSync(specDest)) {
  console.log(`[generate-types] Using existing local spec: ${specDest}`);
} else {
  console.error(
    "[generate-types] No openapi-public.yaml found. Place it in the project root, or use --from-api to fetch from the live API.",
  );
  process.exit(1);
}

console.log("[generate-types] Generating TypeScript types...");
execSync(
  `npx openapi-typescript "${specDest}" -o "${typesDest}" --alphabetize --export-type`,
  { stdio: "inherit", cwd: sdkRoot },
);

console.log(`[generate-types] Types written to ${typesDest}`);
