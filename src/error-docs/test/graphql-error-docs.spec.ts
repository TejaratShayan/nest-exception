import {
  addOperationErrorDocsToSdl,
  applyOperationErrorDocsToSchema,
  describeGraphqlOperationErrors,
  GRAPHQL_ERRORS_HEADING,
} from '../graphql-error-docs';
import {
  operationErrorRows,
  operationErrorTable,
} from '../operation-error-docs.format';
import {
  buildSchema,
  graphql,
  GraphQLSchema,
  Kind,
  ObjectTypeDefinitionNode,
  parse,
} from 'graphql';

import { makeOperationErrorDocs } from './helpers';

const SECTION = [
  `${GRAPHQL_ERRORS_HEADING} — devKey در \`errors[0].extensions.originalError.devKey\``,
  operationErrorTable(
    operationErrorRows(['RULE_1001', 'VLD_DOC_1001'], makeOperationErrorDocs()),
    true,
  ),
].join('\n\n');

describe('describeGraphqlOperationErrors', () => {
  const docs = makeOperationErrorDocs();

  it('is the error section alone for an operation without a description', () => {
    expect(
      describeGraphqlOperationErrors(
        undefined,
        'gateway_createAccessRule',
        docs,
      ),
    ).toBe(SECTION);
    expect(
      describeGraphqlOperationErrors(null, 'gateway_createAccessRule', docs),
    ).toBe(SECTION);
  });

  it('appends the error section to an existing description', () => {
    expect(
      describeGraphqlOperationErrors(
        'Creates a chain rule.',
        'gateway_createAccessRule',
        docs,
      ),
    ).toBe(`Creates a chain rule.\n\n${SECTION}`);
  });

  it('keeps an already documented description as it is', () => {
    const once = describeGraphqlOperationErrors(
      'x',
      'gateway_createAccessRule',
      docs,
    );
    expect(
      describeGraphqlOperationErrors(once, 'gateway_createAccessRule', docs),
    ).toBe(once);
  });

  it.each([
    ['an operation without devKeys', 'gateway_ping'],
    ['an unknown operation', 'gateway_unknown'],
    ['a prototype property name', 'toString'],
    ['constructor property name', 'constructor'],
  ])('leaves %s alone', (_title, operation) => {
    expect(describeGraphqlOperationErrors('own', operation, docs)).toBe('own');
    expect(
      describeGraphqlOperationErrors(undefined, operation, docs),
    ).toBeUndefined();
  });
});

describe('addOperationErrorDocsToSdl', () => {
  const docs = makeOperationErrorDocs();
  const SDL = `
    extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])
    type Query { gateway_ping: Boolean }
    type Mutation {
      "Creates a chain rule."
      gateway_createAccessRule: Boolean
    }
    type AccessRule @key(fields: "id") { id: ID! gateway_createAccessRule: Boolean }
  `;

  const descriptionOf = (sdl: string, type: string, field: string) => {
    const definition = parse(sdl).definitions.find(
      (node): node is ObjectTypeDefinitionNode =>
        node.kind === Kind.OBJECT_TYPE_DEFINITION && node.name.value === type,
    );
    return definition?.fields?.find((f) => f.name.value === field)?.description
      ?.value;
  };

  it('adds the error section to the Query and Mutation fields that have devKeys', () => {
    const sdl = addOperationErrorDocsToSdl(SDL, docs);

    expect(descriptionOf(sdl, 'Mutation', 'gateway_createAccessRule')).toBe(
      `Creates a chain rule.\n\n${SECTION}`,
    );
    expect(descriptionOf(sdl, 'Query', 'gateway_ping')).toBeUndefined();
  });

  it('leaves fields of other types and the federation directives alone', () => {
    const sdl = addOperationErrorDocsToSdl(SDL, docs);

    expect(
      descriptionOf(sdl, 'AccessRule', 'gateway_createAccessRule'),
    ).toBeUndefined();
    expect(sdl).toContain('@key(fields: "id")');
    expect(sdl).toContain('extend schema @link');
  });

  it('documents fields of `extend type Query` too', () => {
    const sdl = addOperationErrorDocsToSdl(
      'extend type Mutation { gateway_createAccessRule: Boolean }',
      docs,
    );
    expect(sdl).toContain(GRAPHQL_ERRORS_HEADING);
  });

  it('throws on SDL that is not GraphQL', () => {
    expect(() => addOperationErrorDocsToSdl('type {', docs)).toThrow();
  });
});

describe('applyOperationErrorDocsToSchema', () => {
  const docs = makeOperationErrorDocs();
  const ORIGINAL_SDL = 'type Mutation { gateway_createAccessRule: Boolean }';

  const makeSchema = (): GraphQLSchema => {
    const schema = buildSchema(`
      type Query { gateway_ping: Boolean _service: Service }
      type Service { sdl: String }
      type Mutation { "Creates a chain rule." gateway_createAccessRule: Boolean }
    `);
    schema.getQueryType()!.getFields()['_service'].resolve = () => ({
      sdl: ORIGINAL_SDL,
    });
    return schema;
  };

  it('appends the error section to the description of each documented operation', () => {
    const schema = applyOperationErrorDocsToSchema(makeSchema(), docs);

    expect(
      schema.getMutationType()!.getFields()['gateway_createAccessRule']
        .description,
    ).toBe(`Creates a chain rule.\n\n${SECTION}`);
    expect(
      schema.getQueryType()!.getFields()['gateway_ping'].description,
    ).toBeUndefined();
  });

  it('answers _service { sdl } with the documented SDL, the same text on every call', async () => {
    const schema = applyOperationErrorDocsToSchema(makeSchema(), docs);
    const ask = () => graphql({ schema, source: '{ _service { sdl } }' });

    const first = await ask();
    const second = await ask();

    expect(first.errors).toBeUndefined();
    expect(first.data).toEqual({
      _service: { sdl: addOperationErrorDocsToSdl(ORIGINAL_SDL, docs) },
    });
    expect(second.data).toEqual(first.data);
  });

  it('passes an empty _service answer through unchanged', async () => {
    const schema = makeSchema();
    schema.getQueryType()!.getFields()['_service'].resolve = () => null;
    applyOperationErrorDocsToSchema(schema, docs);

    const answer = await graphql({ schema, source: '{ _service { sdl } }' });

    expect(answer.data).toEqual({ _service: null });
  });

  it('works on a schema with no mutations and no _service field', () => {
    const schema = buildSchema('type Query { gateway_ping: Boolean }');
    expect(applyOperationErrorDocsToSchema(schema, docs)).toBe(schema);
  });

  it('changes the schema in place and returns it', () => {
    const schema = makeSchema();
    expect(applyOperationErrorDocsToSchema(schema, docs)).toBe(schema);
  });
});
