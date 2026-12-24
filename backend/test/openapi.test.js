// Keeps the generated API docs complete and internally consistent. Whether they match
// what the routes really do is checked in routes.smoke.test.js, which calls each one.
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://example.supabase.co';
process.env.SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'anon-key';
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'service-role-key';

const [{ default: app }, { generateOpenApiSpec }, { mergeDocs }] = await Promise.all([
  import('../src/app.js'),
  import('../src/shared/docs/openapi.js'),
  import('../src/shared/docs/moduleDocs.js')
]);

const spec = generateOpenApiSpec(app);
const documented = mergeDocs('operations');
const operations = Object.entries(spec.paths).flatMap(([path, methods]) =>
  Object.entries(methods).map(([method, operation]) => ({ key: `${method.toUpperCase()} ${path}`, operation }))
);

const resolve = (ref) => ref.replace('#/', '').split('/').reduce((node, key) => node?.[key], spec);

const collectRefs = (node, refs = new Set()) => {
  if (node && typeof node === 'object') {
    if (typeof node.$ref === 'string') refs.add(node.$ref);
    Object.values(node).forEach((child) => collectRefs(child, refs));
  }
  return refs;
};

// Just enough JSON Schema to catch an example that drifted from its schema.
const findMismatch = (schema, value, at) => {
  if (!schema || value === undefined) return null;
  if (schema.$ref) return findMismatch(resolve(schema.$ref), value, at);
  if (value === null) return schema.nullable ? null : `${at} is null`;
  if (schema.oneOf) {
    const results = schema.oneOf.map((option) => findMismatch(option, value, at));
    return results.includes(null) ? null : results[0];
  }
  if (schema.allOf) {
    // Properties may sit in any of the parts, so check against all of them combined.
    const parts = schema.allOf.map((part) => (part.$ref ? resolve(part.$ref) : part));
    const flat = parts.flatMap((part) => part.allOf?.map((inner) => (inner.$ref ? resolve(inner.$ref) : inner)) ?? [part]);
    const properties = Object.assign({}, ...flat.map((part) => part.properties));
    return findMismatch({ type: 'object', properties, required: flat.flatMap((part) => part.required ?? []) }, value, at);
  }
  if (schema.enum && !schema.enum.includes(value)) return `${at} is not one of ${schema.enum}`;
  if (schema.type === 'array') {
    if (!Array.isArray(value)) return `${at} is not an array`;
    return value.map((item, index) => findMismatch(schema.items, item, `${at}[${index}]`)).find(Boolean) ?? null;
  }
  if (schema.type === 'object') {
    if (typeof value !== 'object' || Array.isArray(value)) return `${at} is not an object`;
    const missing = (schema.required ?? []).find((name) => !(name in value));
    if (missing) return `${at}.${missing} is missing`;
    for (const [name, child] of Object.entries(value)) {
      const childSchema = schema.properties?.[name] ?? schema.additionalProperties;
      if (!childSchema) return `${at}.${name} is not in the schema`;
      const mismatch = childSchema === true ? null : findMismatch(childSchema, child, `${at}.${name}`);
      if (mismatch) return mismatch;
    }
    return null;
  }
  const expected = { integer: 'number', number: 'number', string: 'string', boolean: 'boolean' }[schema.type];
  return expected && typeof value !== expected ? `${at} is not a ${schema.type}` : null;
};

test('every route is documented, and every entry belongs to a route', () => {
  const mounted = operations.map(({ key }) => key).sort();
  assert.deepEqual(
    Object.keys(documented).sort(),
    mounted,
    'add or remove the entry under `operations` in the *.openapi.js file of the module'
  );
});

test('every operation has a distinct summary and says who may call it', () => {
  const seen = new Map();
  for (const { key, operation } of operations) {
    assert.ok(!seen.has(operation.summary), `${key} has the same summary as ${seen.get(operation.summary)}`);
    seen.set(operation.summary, key);

    const { isPublic, roles } = documented[key];
    assert.ok(isPublic || roles?.length, `${key} needs roles or isPublic`);
  }
});

test('every tag has a description', () => {
  assert.deepEqual(spec.tags.filter((tag) => !tag.description).map((tag) => tag.name), []);
});

test('every reference resolves and no schema is left unused', () => {
  const refs = collectRefs(spec);
  assert.deepEqual([...refs].filter((ref) => !resolve(ref)), []);

  const unused = Object.keys(spec.components.schemas).filter((name) => !refs.has(`#/components/schemas/${name}`));
  assert.deepEqual(unused, []);
});

test('every example matches its schema', () => {
  const problems = [];
  const check = (label, media) => {
    const examples = media.examples ? Object.values(media.examples).map(({ value }) => value) : [media.example];
    if (examples.includes(undefined)) problems.push(`${label} has no example`);
    problems.push(...examples.map((value) => findMismatch(media.schema, value, label)).filter(Boolean));
  };

  for (const { key, operation } of operations) {
    if (documented[key].raw) continue;
    Object.entries(operation.requestBody?.content ?? {}).forEach(([type, media]) => check(`${key} ${type}`, media));
    Object.entries(operation.responses)
      .filter(([status]) => status.startsWith('2'))
      .forEach(([status, { content }]) => check(`${key} ${status}`, content['application/json']));
  }
  assert.deepEqual(problems, []);
});
