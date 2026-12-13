/**
 * The shape of `src/error-code-operations.json`: for every REST route and every GraphQL operation,
 * the devKeys it can answer with, plus the status and message of each of those devKeys.
 *
 * The file is written by `npm run error-docs` (`tools/error-docs`), which follows each handler
 * through its use case, workflow, steps, ports and adapters with the TypeScript compiler. The
 * running app only reads it: `main.ts` turns it into Swagger error responses and `AppModule` into
 * the description of every GraphQL operation.
 *
 * @example
 * const docs: OperationErrorDocs = {
 *   codes: { ENC_1001: { status: 404, message: 'مصوبه یافت نشد' } },
 *   rest: {
 *     'OrderController.cancelOrder': {
 *       method: 'POST',
 *       path: 'order/cancel-order',
 *       codes: ['ENC_1001'],
 *     },
 *   },
 *   graphql: {},
 * };
 */
export interface OperationErrorDocs {
  /** Every devKey any operation lists, with what the caller gets for it. */
  codes: Record<string, OperationErrorCode>;
  /** REST routes, keyed by `<ControllerClass>.<handlerMethod>`. */
  rest: Record<string, RestOperationErrors>;
  /** GraphQL operations, keyed by the operation name, for example `gateway_createAccessRule`. */
  graphql: Record<string, GraphqlOperationErrors>;
}

/**
 * What a caller gets back for one devKey.
 *
 * @example
 * const code: OperationErrorCode = { status: 404, message: 'مصوبه یافت نشد' };
 */
export interface OperationErrorCode {
  /**
   * The HTTP status the error is answered with, or `null` when it is not fixed: `COMMON_1001`,
   * for example, carries the status of whatever unexpected error it wraps.
   */
  status: number | null;
  /** The Persian message the caller sees, or an empty string when the source has none. */
  message: string;
}

/**
 * The devKeys one REST route can answer with.
 *
 * @example
 * const route: RestOperationErrors = {
 *   method: 'POST',
 *   path: 'order/cancel-order',
 *   codes: ['ENC_1001', 'VLD_ENC_1001'],
 * };
 */
export interface RestOperationErrors {
  /** The HTTP method, upper case. */
  method: string;
  /** The route path as the handler declares it, without the controller prefix. */
  path: string;
  /** The devKeys, sorted. */
  codes: string[];
}

/**
 * The devKeys one GraphQL operation can answer with.
 *
 * @example
 * const operation: GraphqlOperationErrors = {
 *   type: 'Mutation',
 *   handler: 'AccessRuleResolver.gateway_createAccessRule',
 *   codes: ['CHR_1001'],
 * };
 */
export interface GraphqlOperationErrors {
  /** The root type the operation hangs off. */
  type: 'Query' | 'Mutation';
  /** `<ResolverClass>.<method>` that serves the operation. */
  handler: string;
  /** The devKeys, sorted. */
  codes: string[];
}
