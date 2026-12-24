import { defineConfig } from "vitest/config";

/**
 * Vitest configuration for the Neki engine.
 *
 * Tests target the deterministic core (dedupe, dispatch, optimizer, fairness,
 * verification) plus the Gemini schema layer, so the suite runs in a plain Node
 * environment with no browser, no network and no API key.
 *
 * `resolve.tsconfigPaths` reuses the `@/*` alias from tsconfig.json natively.
 */
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
