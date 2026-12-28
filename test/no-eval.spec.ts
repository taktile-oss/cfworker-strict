import { describe, expect, it } from 'vitest';
import {
  checkMetaSchema,
  checkSchema,
  checkSchemaStrict,
  type StrictOptions
} from '../src/index.js';
import { expectedHere } from './strict/differences.js';
import fixtures from './strict/fixtures.json' with { type: 'json' };

const variants = fixtures.variants as { options: StrictOptions }[];
const cases = fixtures.cases as {
  name: string;
  schema: unknown;
  expected: { valid: boolean }[];
  expectedNonStrict: { valid: boolean }[];
  expectedMetaSchema: { valid: boolean };
}[];

describe('no eval', () => {
  it('checks schemas without eval or the Function constructor', () => {
    const global = globalThis as unknown as Record<string, unknown>;
    const functionPrototype = Function.prototype as { constructor: unknown };
    const original = {
      eval: global['eval'],
      Function: global['Function'],
      constructor: functionPrototype.constructor
    };

    let blockedCalls = 0;
    const block = (name: string) => {
      const blocked = function () {
        blockedCalls++;
        throw new EvalError(`${name} is not available.`);
      };
      // Keep `instanceof Function` true for ordinary functions.
      blocked.prototype = functionPrototype;
      return blocked;
    };

    let probes = 0;
    let probeCalls = 0;
    const results: { name: string; expected: boolean; actual: boolean }[] = [];

    global['eval'] = block('eval');
    global['Function'] = block('Function');
    functionPrototype.constructor = block('Function.prototype.constructor');
    try {
      // The replacements are the ones a caller reaches.
      for (const probe of [
        () => (0, eval)('1'),
        () => new Function('return 1'),
        () => (() => 1).constructor('return 1')
      ]) {
        try {
          probe();
        } catch {
          probes++;
        }
      }
      probeCalls = blockedCalls;
      blockedCalls = 0;

      for (const { name, schema, ...expected } of cases) {
        variants.forEach(({ options }, index) => {
          results.push({
            name: `${name}, strict, variant ${index}`,
            expected: expectedHere(name, expected.expected[index]!).valid,
            actual: checkSchemaStrict(schema, options) === null
          });
          results.push({
            name: `${name}, not strict, variant ${index}`,
            expected: expectedHere(name, expected.expectedNonStrict[index]!)
              .valid,
            actual: checkSchema(schema, options) === null
          });
        });
        results.push({
          name: `${name}, meta-schema`,
          expected: expected.expectedMetaSchema.valid,
          actual: checkMetaSchema(schema) === null
        });
      }
    } finally {
      global['eval'] = original.eval;
      global['Function'] = original.Function;
      functionPrototype.constructor = original.constructor;
    }

    expect(probes).to.equal(3);
    expect(probeCalls).to.equal(3);
    expect(blockedCalls, 'calls to eval or Function').to.equal(0);
    expect(results.length).to.be.greaterThan(3000);
    expect(results.filter(r => r.actual !== r.expected)).to.deep.equal([]);
  });
});
