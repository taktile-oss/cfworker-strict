# Rules for work in this repository

This repository is public. Put nothing private in code, tests, fixtures,
commits, pull requests or issues: no internal ticket IDs or links, no customer
or usage data, no internal paths.

- The package must match Ajv: which schemas pass, and the message for a schema
  that fails. A change that makes it differ from Ajv is a bug, however
  sensible the new behaviour looks.
- The exception is a schema that `@cfworker/json-schema` cannot validate by a
  decision of its maintainers. The package refuses it. Each such difference
  is listed in `test/strict/differences.ts` and described in the README
  under "Where it differs from Ajv", with a link to the upstream decision. A
  difference only refuses a schema that Ajv accepts: an error of Ajv stays.
- `test/strict/fixtures.json` is written by `npm run fixtures`. Never edit it
  by hand. To cover a new case, add the schema to `test/strict/cases.mjs` and
  record the fixtures again.
- The package must not call `eval` or the `Function` constructor, and must not
  depend on a package that does. Ajv stays a development dependency.
- Import `@cfworker/json-schema` only through its public exports. A change
  that the library needs goes to https://github.com/cfworker/cfworker, not
  into a copy here.
- Workflows use only GitHub-owned actions, pinned to a full commit SHA.
- Before a pull request: `npm run lint`, `npm run typecheck`, `npm test`.
