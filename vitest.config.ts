import { defineConfig } from 'vitest/config';

// CFWORKER_SRC runs the tests against a source checkout of
// @cfworker/json-schema instead of the installed release.
const source = process.env['CFWORKER_SRC'];

export default defineConfig({
  test: { include: ['test/**/*.spec.ts'] },
  resolve: {
    alias: source ? { '@cfworker/json-schema': source } : {}
  }
});
