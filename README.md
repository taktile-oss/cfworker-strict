# cfworker-strict

Checks a JSON Schema the way [Ajv](https://github.com/ajv-validator/ajv) does
in strict mode, without generating code.

Ajv compiles a schema to JavaScript with `new Function`. A page whose Content
Security Policy has no `'unsafe-eval'` cannot run that.
[`@cfworker/json-schema`](https://github.com/cfworker/cfworker/tree/main/packages/json-schema)
validates without code generation, but it accepts every schema: it has no
strict mode. This package adds the schema checks of Ajv's strict mode on top
of it, so an application can leave Ajv and still refuse the same schemas.
It refuses a few schemas that Ajv accepts: see
[Where it differs from Ajv](#where-it-differs-from-ajv).

It checks schemas only. To validate a value against a schema, use `Validator`
of `@cfworker/json-schema`.

## Install

The package is not on npm yet. Build it from this repository:

```sh
npm ci
npm run build
npm pack
```

`@cfworker/json-schema` 4.1.8 or later is a peer dependency.

## Use

```ts
import { checkSchemaStrict } from 'cfworker-strict';

const error = checkSchemaStrict({
  type: 'object',
  properties: { name: { type: 'string' } },
  required: ['name', 'age']
});
// {
//   kind: 'strictRequired',
//   detail: { rule: 'requiredNotDefined', property: 'age' },
//   message: 'strict mode: required property "age" is not defined at "#" (strictRequired)',
//   path: '#/required'
// }
```

Every check returns the first error, or `null` for a schema that passes.

| Function                               | Same as in Ajv                                           |
| -------------------------------------- | -------------------------------------------------------- |
| `checkSchemaStrict(schema, options?)`  | `new Ajv2020({ strict: true }).compile(schema)` throws   |
| `checkSchema(schema, options?)`        | `new Ajv2020({ strict: false }).compile(schema)` throws  |
| `checkMetaSchema(schema)`              | `ajv.validateSchema(schema)` is false                    |
| `assertSchemaStrict(schema, options?)` | Like `checkSchemaStrict`, but throws a `StrictModeError` |

`StrictValidator` is a `Validator` whose constructor calls
`assertSchemaStrict` first.

Options:

| Option            | Same as in Ajv                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| `allowUnionTypes` | The option of the same name.                                                                     |
| `keywords`        | `ajv.addKeyword`. `true` accepts any value; a type, or a list of types, is the `schemaType`.     |
| `formats`         | `ajv.addFormat(name, true)`. The formats of `ajv-formats` are known without it: `strictFormats`. |

An error has four fields:

- `kind`: `schema`, `unknownKeyword`, `unknownFormat`, `ignoredKeyword`,
  `strictTypes`, `strictRequired`, `strictTuples`, `strictSchema`, `ref` or
  `compile`.
- `detail`: the same error as data, for an application that writes its own
  message. See below.
- `message`: the message of the error that Ajv throws. For a schema that is
  not valid against the meta-schema, Ajv lists every problem and this package
  gives the first one.
- `path`: where in the schema the error is, as a URI fragment JSON pointer
  such as `#/properties/name`.

### `detail`

`detail.rule` says which rule the schema breaks. The other fields of `detail`
are the values that Ajv's message names. `StrictDetail` is a union on `rule`,
so a `switch` over it can be checked for completeness by TypeScript.

| `rule`                        | `kind`                | Other fields          |
| ----------------------------- | --------------------- | --------------------- |
| `notASchema`                  | `schema`              |                       |
| `metaSchema`                  | `schema`              |                       |
| `unknownMetaSchema`           | `schema`              | `metaSchema`          |
| `unknownKeyword`              | `unknownKeyword`      | `keyword`             |
| `unknownFormat`               | `unknownFormat`       | `format`              |
| `missingType`                 | `strictTypes`         | `keyword`, `types`    |
| `typeNotAllowed`              | `strictTypes`         | `type`, `allowed`     |
| `unionType`                   | `strictTypes`         | `types`               |
| `requiredNotDefined`          | `strictRequired`      | `property`            |
| `openTuple`                   | `strictTuples`        | `length`              |
| `ignoredKeyword`              | `ignoredKeyword`      | `keyword`, `needs`    |
| `containsAlwaysValid`         | `ignoredKeyword`      |                       |
| `containsNeverValid`          | `strictSchema`        |                       |
| `propertyMatchesPattern`      | `strictSchema`        | `property`, `pattern` |
| `unresolvedReference`         | `ref`                 | `reference`           |
| `nonSchemaReference`          | `ref`                 | `reference`           |
| `ambiguousReference`          | `ref`                 | `reference`           |
| `duplicateId`                 | `ref`                 | `id`                  |
| `referenceCycle`              | `compile`             |                       |
| `malformedUri`                | `compile`             |                       |
| `invalidPattern`              | `compile`             | `pattern`             |
| `invalidAnchor`               | `compile`             | `anchor`              |
| `keywordValueType`            | `compile` or `schema` | `keyword`, `types`    |
| `emptyEnum`                   | `compile`             |                       |
| `unsupportedKeyword`          | `compile`             | `keyword`             |
| `unsupportedDynamicReference` | `compile`             |                       |
| `nullableWithoutType`         | `compile`             |                       |
| `nullableContradictsType`     | `compile`             |                       |
| `formatLimitWithoutFormat`    | `compile`             | `keyword`             |
| `formatLimitWithoutOrder`     | `compile`             | `keyword`, `format`   |

Ajv has no such field, so the fixtures do not cover it. `test/strict.spec.ts`
has one schema for every rule, and checks that every error of the fixtures
names a rule of the right kind.

## Limits

- Draft 2020-12 only.
- A reference must resolve within the schema. Nothing is fetched.
- Of Ajv's options, only the three above. The strict mode switches
  (`strictTypes`, `strictTuples`, `strictRequired` and the others) are all on,
  and `allowMatchingProperties` is off.

## Where it differs from Ajv

The package refuses one kind of schema that Ajv accepts.

**A `$ref` with a JSON Pointer to a place that does not hold a schema.** Ajv
resolves a JSON Pointer to any value in the schema document and compiles
that value as a schema. So it accepts all of these:

```json
{
  "type": "object",
  "properties": {
    "a": { "$ref": "#/examples/0" },
    "b": { "$ref": "#/$defs/kinds/enum/0" },
    "c": { "$ref": "#/$defs/kinds/const" },
    "d": { "$ref": "#/default" }
  },
  "examples": [{ "type": "string" }],
  "default": { "type": "string" },
  "$defs": {
    "kinds": { "enum": [{ "type": "string" }], "const": { "type": "string" } }
  }
}
```

The value of `examples`, `enum`, `const` or `default` is data, not a schema.
The JSON Schema specification leaves such a reference undefined, in draft
2020-12 (section 9.4.2) and in the text of the coming stable version:
[References to Possible Non-Schemas](https://github.com/json-schema-org/json-schema-spec/blob/aa9b2d32fc1a346fd20a2bb642408b9cc384dc81/specs/jsonschema-core.md?plain=1#L1389-L1400).
`@cfworker/json-schema` does not resolve it, and its maintainer decided to
keep it so in
[cfworker/cfworker#386](https://github.com/cfworker/cfworker/pull/386):
`validate` throws `Unresolved $ref`. A check that accepted the schema would
let an error through to the first validation.

So the three checks give this error, with `detail.rule` `nonSchemaReference`:

```
reference #/examples/0 does not point to a schema
```

The rule follows what the library can resolve. It reads the keyword lists
that the library exports, so it follows the installed version. Each step of
the pointer must go through one of these:

- a list of schemas (`prefixItems`, `allOf`, `anyOf`, `oneOf`), and then an
  index;
- a map of schemas (`$defs`, `definitions`, `properties`,
  `patternProperties`, `dependentSchemas`), and then a name;
- any other keyword whose value is an object or a boolean, except the
  keywords that hold a plain value (`const`, `default`, `enum`, `type`,
  `required`, `pattern` and the like).

The list or the map itself is not a schema, so `#/$defs` and `#/allOf` are
refused. So is `#/` at the root, which Ajv reads as the root.

The error is reported last. A schema that Ajv refuses gets the error that
Ajv gives, also when it holds such a reference.

`test/strict/differences.ts` lists the fixture schemas with this difference.
For each of them the tests check that Ajv still accepts the schema and that
this package refuses it. Another test validates values against every fixture
schema that the strict check accepts, and expects that the library resolves
every reference.

Two more cases are not differences of the checks, but they matter when you
validate afterwards:

- `checkSchema` follows Ajv without strict mode, which ignores `if` when the
  schema has neither `then` nor `else`, and so ignores a reference inside it
  that does not resolve. `@cfworker/json-schema` evaluates the `if` and
  throws. `checkSchemaStrict` refuses such a schema.
- `@cfworker/json-schema` before 4.2.0 does not know `$dynamicAnchor`, so it
  throws for a `$ref` to one.

## How it stays compatible with Ajv

Ajv is a development dependency of this repository and nothing more. It is
not part of the built package.

- `test/strict/cases.mjs` holds 446 schemas. Each one runs with three sets of
  options.
- `npm run fixtures` runs every one of them through Ajv 8.20.0 with
  ajv-formats 3.0.1 and writes what Ajv says to `test/strict/fixtures.json`:
  compiled with strict mode, compiled without it, and checked against the
  meta-schema alone.
- `npm test` compares the three checks with that record: the same schemas
  pass, and a schema that fails gives the same message. The schemas of
  `test/strict/differences.ts` are the exception.
- CI records the fixtures again on every pull request and fails if the file
  in the repository is different.
- The `ajv-latest` workflow runs every week. It records the fixtures with the
  newest Ajv that is at least two weeks old and runs the tests against them.
  A failure means that Ajv changed what it accepts.

To follow a new Ajv version: raise `ajv` and `ajv-formats` in
`package.json`, run `npm run fixtures`, and change `src/strict.ts` until
`npm test` passes. To cover a new case, add the schema to
`test/strict/cases.mjs` and record the fixtures again. Never edit
`fixtures.json` by hand.

`test/no-eval.spec.ts` replaces `eval` and the `Function` constructor with
functions that throw, runs every check on every fixture schema, and expects
that nothing calls them.

## Development

```sh
npm ci
npm run lint
npm run typecheck
npm test
```

`CFWORKER_SRC=<path to packages/json-schema/src/index.ts> npm test` runs the
tests against a source checkout of `@cfworker/json-schema` instead of the
installed release.

## License

MIT. See [LICENSE.md](LICENSE.md) and
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
