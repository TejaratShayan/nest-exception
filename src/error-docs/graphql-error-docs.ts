import {
  operationErrorRows,
  operationErrorTable,
} from './operation-error-docs.format';
import { OperationErrorDocs } from './operation-error-docs.types';
import {
  FieldDefinitionNode,
  GraphQLFieldResolver,
  GraphQLSchema,
  Kind,
  parse,
  print,
  visit,
} from 'graphql';

/** The root types whose fields are operations. */
const ROOT_TYPES = new Set(['Query', 'Mutation']);

/** The heading of the error section; also how an already documented description is recognised. */
export const GRAPHQL_ERRORS_HEADING = '**خطاهای ممکن**';

/**
 * The description of a GraphQL operation with its error section appended: a table of every devKey
 * it can answer with, its HTTP status and its message.
 *
 * @param description - The operation's own description, if any.
 * @param operation - The operation name, for example `gateway_createAccessRule`.
 * @param docs - The content of `error-code-operations.json`.
 * @returns The new description; the old one unchanged when the operation has no devKeys or is
 * already documented.
 *
 * @example
 * describeGraphqlOperationErrors(undefined, 'gateway_cancelOrder', docs);
 * // '**خطاهای ممکن** — devKey در errors[0].extensions.originalError.devKey\n\n| devKey | HTTP | message |...'
 */
export function describeGraphqlOperationErrors(
  description: string | undefined | null,
  operation: string,
  docs: OperationErrorDocs,
): string | undefined {
  const entry = Object.prototype.hasOwnProperty.call(docs.graphql, operation)
    ? docs.graphql[operation]
    : undefined;
  const current = description ?? undefined;
  if (!entry || entry.codes.length === 0) {
    return current;
  }
  if (current?.includes(GRAPHQL_ERRORS_HEADING)) {
    return current;
  }
  const section = [
    `${GRAPHQL_ERRORS_HEADING} — devKey در \`errors[0].extensions.originalError.devKey\``,
    operationErrorTable(operationErrorRows(entry.codes, docs), true),
  ].join('\n\n');
  return current ? `${current}\n\n${section}` : section;
}

/**
 * Adds the error section to every Query and Mutation field of a subgraph SDL, the text the
 * federation router reads from `_service { sdl }`. Everything else in the SDL is kept.
 *
 * @param sdl - The subgraph SDL.
 * @param docs - The content of `error-code-operations.json`.
 * @returns The SDL with the descriptions added.
 * @throws If `sdl` is not valid GraphQL.
 *
 * @example
 * addOperationErrorDocsToSdl('type Query { gateway_x: Boolean }', docs);
 * // 'type Query {\n  """\n  **خطاهای ممکن** ...\n  """\n  gateway_x: Boolean\n}'
 */
export function addOperationErrorDocsToSdl(
  sdl: string,
  docs: OperationErrorDocs,
): string {
  let rootDepth = 0;
  const document = visit(parse(sdl), {
    ObjectTypeDefinition: {
      enter: (node) => {
        if (ROOT_TYPES.has(node.name.value)) rootDepth++;
      },
      leave: (node) => {
        if (ROOT_TYPES.has(node.name.value)) rootDepth--;
      },
    },
    ObjectTypeExtension: {
      enter: (node) => {
        if (ROOT_TYPES.has(node.name.value)) rootDepth++;
      },
      leave: (node) => {
        if (ROOT_TYPES.has(node.name.value)) rootDepth--;
      },
    },
    FieldDefinition: (node): FieldDefinitionNode | undefined => {
      if (rootDepth === 0) {
        return undefined;
      }
      const description = describeGraphqlOperationErrors(
        node.description?.value,
        node.name.value,
        docs,
      );
      if (
        description === undefined ||
        description === node.description?.value
      ) {
        return undefined;
      }
      return {
        ...node,
        description: { kind: Kind.STRING, value: description, block: true },
      };
    },
  });
  return print(document);
}

/**
 * Documents the errors of every GraphQL operation; meant for `GraphQLModule`'s `transformSchema`.
 *
 * Two places are written, because they are read by different clients:
 * - the description of each Query/Mutation field of the running schema, which introspection (the
 *   playground of this service) shows;
 * - the SDL `_service { sdl }` answers, which the federation router composes the supergraph from.
 *   Nest prints that SDL before `transformSchema` runs, so its resolver is wrapped to add the
 *   same descriptions.
 *
 * The schema is changed in place and returned.
 *
 * @param schema - The schema Nest built.
 * @param docs - The content of `error-code-operations.json`.
 * @returns The same schema.
 *
 * @example
 * GraphQLModule.forRootAsync({
 *   useFactory: () => ({
 *     transformSchema: (schema) =>
 *       applyOperationErrorDocsToSchema(schema, loadOperationErrorDocs()),
 *   }),
 * });
 */
export function applyOperationErrorDocsToSchema(
  schema: GraphQLSchema,
  docs: OperationErrorDocs,
): GraphQLSchema {
  for (const root of [schema.getQueryType(), schema.getMutationType()]) {
    for (const field of Object.values(root?.getFields() ?? {})) {
      const description = describeGraphqlOperationErrors(
        field.description,
        field.name,
        docs,
      );
      if (description !== undefined) field.description = description;
    }
  }

  const service = schema.getQueryType()?.getFields()['_service'];
  const resolveService = service?.resolve;
  if (service && resolveService) {
    const documented = new Map<string, string>();
    const resolve: GraphQLFieldResolver<unknown, unknown> = async (
      source,
      args,
      context,
      info,
    ) => {
      const answer = (await resolveService(source, args, context, info)) as
        { sdl?: string } | null | undefined;
      if (!answer?.sdl) {
        return answer;
      }
      let sdl = documented.get(answer.sdl);
      if (sdl === undefined) {
        sdl = addOperationErrorDocsToSdl(answer.sdl, docs);
        documented.set(answer.sdl, sdl);
      }
      return { ...answer, sdl };
    };
    service.resolve = resolve;
  }
  return schema;
}
