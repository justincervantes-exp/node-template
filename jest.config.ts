import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  transform: {
    "^.+\\.tsx?$": ["ts-jest", { tsconfig: "tsconfig.spec.json" }],
  },
  roots: ["<rootDir>/src", "<rootDir>/tests"],
  testMatch: ["**/*.test.ts"],
  setupFiles: ["<rootDir>/tests/setup.ts"],
  clearMocks: true,
  moduleNameMapper: {
    // `jose` (via jwks-rsa) is ESM-only and unparseable by Jest's CJS runtime.
    // Tests never exercise JWKS verification, so map it to a stub.
    "^jose$": "<rootDir>/tests/stubs/jose.stub.js",
  },
  collectCoverageFrom: [
    "src/**/*.ts",
    // Boot/seam files are excluded from coverage until real logic lands.
    "!src/server.ts",
    "!src/lib/**",
  ],
  // CLAUDE.md mandate. Enforced only when coverage is collected
  // (`npm run test:coverage`); `npm test` runs without coverage.
  coverageThreshold: {
    global: { branches: 90, functions: 90, lines: 90, statements: 90 },
  },
};

export default config;
