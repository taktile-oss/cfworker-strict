/**
 * The schemas of ./cases.mjs that Ajv accepts and this package refuses, on
 * purpose. The fixtures keep what Ajv says. The tests read the verdict that
 * this package must give through `expectedHere`.
 *
 * To add a difference: add the case to ./cases.mjs, record the fixtures, add
 * the case here with the error of this package, and describe the difference
 * in the README.
 */

interface Verdict {
  valid: boolean;
  message?: string;
}

/**
 * A `$ref` with a JSON Pointer to a place that does not hold a schema. Ajv
 * follows it. The specification leaves it undefined, and
 * `@cfworker/json-schema` throws for it when it validates. Each case is
 * listed with its reference.
 */
export const nonSchemaReferences: Record<string, string> = {
  '$ref "#/" at the root': '#/',
  '$ref to an array': '#/required',
  '$ref to a number': '#/minProperties',
  '$ref into enum': '#/$defs/e/enum/0',
  '$ref into const': '#/$defs/e/const',
  '$ref into examples': '#/examples/0',
  '$ref into enum that holds a schema': '#/$defs/e/enum/0',
  '$ref into const that holds a schema': '#/$defs/e/const',
  '$ref into default': '#/default',
  '$ref to an empty $defs': '#/$defs',
  '$ref into examples from a schema with its own $id': '#/examples/0'
};

export function nonSchemaReferenceMessage(reference: string): string {
  return `reference ${reference} does not point to a schema`;
}

/**
 * What this package must say for a case, given what Ajv says. An error of
 * Ajv stays: a difference only refuses a schema that Ajv accepts.
 */
export function expectedHere(name: string, ajv: Verdict): Verdict {
  const reference = nonSchemaReferences[name];
  if (reference === undefined || !ajv.valid) {
    return ajv;
  }
  return { valid: false, message: nonSchemaReferenceMessage(reference) };
}
