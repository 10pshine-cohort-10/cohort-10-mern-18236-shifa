/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "jsdom",
  setupFiles: ["<rootDir>/jest.polyfills.cjs"],
  setupFilesAfterEnv: ["<rootDir>/src/setupTests.ts"],
  transform: {
    "^.+\\.(ts|tsx)$": [
      "@swc/jest",
      {
        jsc: {
          parser: { syntax: "typescript", tsx: true },
          transform: {
            react: { runtime: "automatic" },
            // Jest runs CommonJS and cannot read Vite's import.meta.env,
            // so tests see an empty env object and api.ts falls back to "/api".
            optimizer: { globals: { vars: { "import.meta.env": "{}" } } },
          },
        },
      },
    ],
  },
  moduleNameMapper: {
    "\\.css$": "<rootDir>/src/test/styleMock.ts",
  },
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/main.tsx",
    "!src/**/*.test.{ts,tsx}",
    "!src/test/**",
    "!src/setupTests.ts",
    "!src/**/*.d.ts",
  ],
  coverageDirectory: "coverage",
    // Paths in lcov.info start with "frontend/", so SonarQube (run from the repo root) can match them.
  coverageReporters: ["text-summary", ["lcov", { projectRoot: ".." }]],
};
