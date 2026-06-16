import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // describe/it/expect available without imports (typed via tsconfig.spec.json
    // "vitest/globals"). Keeps the existing tests unchanged.
    globals: true,
    environment: "node",
    // Runs once before the suite to populate required config env vars.
    setupFiles: ["tests/setup.ts"],
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    // Vitest runs ESM natively, so the old `jose` Jest stub is no longer needed.
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // Boot/seam files are excluded until real logic lands.
      exclude: ["src/server.ts", "src/lib/**", "src/**/*.test.ts"],
      // CLAUDE.md mandate. Enforced only with `npm run test:coverage`.
      thresholds: { branches: 90, functions: 90, lines: 90, statements: 90 },
    },
  },
});
