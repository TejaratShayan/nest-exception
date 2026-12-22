import { HttpStatus } from '@nestjs/common';
import {
  OpenAPIObject,
  OperationObject,
  ResponseObject,
  SchemaObject,
} from '@nestjs/swagger';
let SERVICE_NAME = 'NEST_INFRA';
export function configureErrorDocsServiceName(name: string): void { SERVICE_NAME = name; }
import {
  OperationErrorRow,
  operationErrorRows,
  operationErrorTable,
} from './operation-error-docs.format';
import {
  OperationErrorDocs,
  RestOperationErrors,
} from './operation-error-docs.types';

/** The name the error envelope schema is registered under in `components.schemas`. */
export const GATEWAY_ERROR_RESPONSE_SCHEMA = 'GatewayErrorResponse';

/** The HTTP methods an OpenAPI path item can hold an operation under. */
const OPERATION_METHODS = [
  'get',
  'put',
  'post',
  'delete',
  'options',
  'head',
  'patch',
  'trace',
] as const;

/** The `traceId` every example shows; a real answer carries the request's correlation id. */
const EXAMPLE_TRACE_ID = '3f1c8a4e-9d2b-4c77-8a1e-5b6d0f2a7c31';

/** A fixed date for the examples, so the document is the same on every boot. */
const EXAMPLE_REQUEST_DATE = '2026-01-01T08:30:00.000Z';

/**
 * The error envelope `GatewayExceptionFilter` answers every REST error with.
 *
 * @example
 * document.components.schemas[GATEWAY_ERROR_RESPONSE_SCHEMA] = gatewayErrorResponseSchema();
 */
export function gatewayErrorResponseSchema(): SchemaObject {
  return {
    type: 'object',
    required: ['from', 'url', 'requestDate', 'isSuccess', 'response'],
    properties: {
      from: { type: 'string', example: SERVICE_NAME, description: 'پاسخگوی درخواست' },
      url: { type: 'string', description: 'آدرس درخواست' },
      requestDate: {
        type: 'string',
        format: 'date-time',
        description: 'تاریخ درخواست',
      },
      isSuccess: { type: 'boolean', example: false },
      response: {
        type: 'object',
        required: ['data'],
        properties: {
          data: {
            type: 'object',
            required: ['statusCode', 'message', 'devKey', 'traceId'],
            properties: {
              statusCode: { type: 'integer', description: 'کد وضعیت' },
              httpStatus: { type: 'string', description: 'متن وضعیت' },
              devKey: { type: 'string', description: 'شناسه یکتای خطا' },
              message: { type: 'string', description: 'متن خطا' },
              traceId: {
                type: 'string',
                description: 'شناسه رهگیری خطا برای جستجو در لاگ‌ها (Fluent)',
              },
              propertyKey: {
                type: 'string',
                description: 'نام فیلد دارای مشکل (خطاهای اعتبارسنجی)',
              },
              details: { type: 'object', description: 'توضیحات اضافه' },
            },
          },
        },
      },
    },
  };
}

/**
 * The route of `docs.rest` a Swagger operation documents. Nest names an operation
 * `<Controller>_<handler>`, adds `_v<n>` for a versioned route, and adds `_<method>` for each
 * method of an `@All` route (`CoreProxyController_proxy_get`); all three shapes are matched to the
 * route key `<Controller>.<handler>`.
 *
 * @param operationId - The operation id from the document.
 * @param docs - The content of `error-code-operations.json`.
 * @returns The route, or `undefined` when the document knows no such handler.
 *
 * @example
 * restRouteForOperation('OrderController_cancelOrder_v1', docs);
 * // docs.rest['OrderController.cancelOrder']
 */
export function restRouteForOperation(
  operationId: string,
  docs: OperationErrorDocs,
): RestOperationErrors | undefined {
  const methodSuffixRe = new RegExp(`_(${OPERATION_METHODS.join('|')})$`);
  const unversioned = operationId.replace(/_v\d+$/, '');
  const withoutMethod = unversioned.replace(methodSuffixRe, '');
  const withoutMethodAndVersion = withoutMethod.replace(/_v\d+$/, '');
  const candidates = [unversioned, withoutMethod, withoutMethodAndVersion];
  for (const candidate of candidates) {
    let separator = candidate.indexOf('_');
    while (separator >= 0) {
      const key = `${candidate.slice(0, separator)}.${candidate.slice(separator + 1)}`;
      if (Object.prototype.hasOwnProperty.call(docs.rest, key)) {
        return docs.rest[key];
      }
      separator = candidate.indexOf('_', separator + 1);
    }
  }
  return undefined;
}

/**
 * One example answer per devKey, as the filter would send it.
 *
 * @param row - The devKey with its status and message.
 * @param url - The route path, shown as the envelope's `url`.
 * @returns The example envelope.
 *
 * @example
 * errorExample({ code: 'DOC_1001', status: 404, message: 'سند یافت نشد' }, '/v1/...');
 * // { from: 'SERVICE_NAME', url: '/v1/...', isSuccess: false, response: { data: { devKey: 'DOC_1001', ... } } }
 */
export function errorExample(
  row: OperationErrorRow,
  url: string,
): Record<string, unknown> {
  const statusCode = row.status ?? HttpStatus.INTERNAL_SERVER_ERROR;
  return {
    from: SERVICE_NAME,
    url,
    requestDate: EXAMPLE_REQUEST_DATE,
    isSuccess: false,
    response: {
      data: {
        statusCode,
        httpStatus: HttpStatus[statusCode] ?? String(statusCode),
        message: row.message,
        devKey: row.code,
        traceId: EXAMPLE_TRACE_ID,
      },
    },
  };
}

/**
 * The error responses of one route: one response per status, each with a table of its devKeys
 * and one example per devKey (Swagger UI shows them in a drop-down). devKeys whose status is not
 * fixed (`COMMON_1001`, any unexpected error) go under `default`.
 *
 * @param route - The route's devKeys.
 * @param docs - The whole document, for statuses and messages.
 * @param url - The route path, used in the examples.
 * @returns Responses keyed by status (`'404'`, …, `'default'`).
 *
 * @example
 * restErrorResponses(docs.rest['OrderController.cancelOrder'], docs, '/v1/{collection}/...');
 * // { '400': { description: '...', content: {...} }, '404': {...}, ... }
 */
export function restErrorResponses(
  route: RestOperationErrors,
  docs: OperationErrorDocs,
  url: string,
): Record<string, ResponseObject> {
  const byStatus = new Map<string, OperationErrorRow[]>();
  for (const row of operationErrorRows(route.codes, docs)) {
    const key = row.status === null ? 'default' : String(row.status);
    byStatus.set(key, [...(byStatus.get(key) ?? []), row]);
  }

  const responses: Record<string, ResponseObject> = {};
  for (const [status, rows] of byStatus) {
    const title =
      status === 'default'
        ? 'خطای پیش‌بینی‌نشده؛ وضعیت HTTP همان خطای اصلی است (مثلاً 401 برای توکن نامعتبر، 500 برای بقیه)'
        : `${status} ${HttpStatus[Number(status)] ?? ''}`.trim();
    responses[status] = {
      description: `${title}\n\n${operationErrorTable(rows, false)}`,
      content: {
        'application/json': {
          schema: {
            $ref: `#/components/schemas/${GATEWAY_ERROR_RESPONSE_SCHEMA}`,
          },
          examples: Object.fromEntries(
            rows.map((row) => [
              row.code,
              {
                summary: row.message ? `${row.code}: ${row.message}` : row.code,
                value: errorExample(row, url),
              },
            ]),
          ),
        },
      },
    };
  }
  return responses;
}

/** Whether a response key is an error: 4xx, 5xx, or `default`. */
function isErrorResponseKey(key: string): boolean {
  return key === 'default' || /^[45]\d\d$/.test(key);
}

/**
 * Writes the devKeys of every REST route into the Swagger document: each documented route gets
 * its error responses (see {@link restErrorResponses}) in place of any it had, and the error
 * envelope schema is registered once. A route the document has but `docs` does not know keeps
 * what it had.
 *
 * @param document - The document from `SwaggerModule.createDocument`. It is changed in place.
 * @param docs - The content of `error-code-operations.json`.
 * @returns The same document, for chaining.
 *
 * @example
 * const document = SwaggerModule.createDocument(app, config, options);
 * applyOperationErrorDocsToSwagger(document, loadOperationErrorDocs());
 * SwaggerModule.setup('/swagger', app, document);
 */
export function applyOperationErrorDocsToSwagger(
  document: OpenAPIObject,
  docs: OperationErrorDocs,
): OpenAPIObject {
  let documented = false;
  for (const [url, pathItem] of Object.entries(document.paths ?? {})) {
    if (!pathItem) continue;
    for (const method of OPERATION_METHODS) {
      const operation: OperationObject | undefined = pathItem[method];
      if (!operation?.operationId) continue;
      const route = restRouteForOperation(operation.operationId, docs);
      if (!route) continue;

      operation.responses = operation.responses ?? {};
      for (const key of Object.keys(operation.responses)) {
        if (isErrorResponseKey(key)) delete operation.responses[key];
      }
      const errorResponses = restErrorResponses(route, docs, url);
      Object.assign(operation.responses, errorResponses);
      if (Object.keys(errorResponses).length > 0) {
        documented = true;
      }
    }
  }

  if (documented) {
    document.components = document.components ?? {};
    document.components.schemas = {
      ...document.components.schemas,
      [GATEWAY_ERROR_RESPONSE_SCHEMA]: gatewayErrorResponseSchema(),
    };
  }
  return document;
}
