import { HttpStatus } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import {
  applyOperationErrorDocsToSwagger,
  configureErrorDocsServiceName,
  errorExample,
  GATEWAY_ERROR_RESPONSE_SCHEMA,
  gatewayErrorResponseSchema,
  restErrorResponses,
  restRouteForOperation,
} from '../src/error-docs/swagger-error-docs';
import { makeOperationErrorDocs } from '../src/error-docs/test/helpers';

afterEach(() => {
  configureErrorDocsServiceName('NEST_INFRA');
});

describe('swagger-error-docs', () => {
  it('builds GatewayErrorResponse schema with configured service name', () => {
    configureErrorDocsServiceName('BILLING_SERVICE');
    const schema = gatewayErrorResponseSchema();
    expect(schema.type).toBe('object');
    expect(schema.properties?.from).toMatchObject({ example: 'BILLING_SERVICE' });
    expect(schema.required).toContain('response');
  });

  describe('restRouteForOperation', () => {
    const docs = makeOperationErrorDocs();

    it('matches standard, versioned, @All method-suffixed, and combined operationIds', () => {
      expect(restRouteForOperation('OrderController_cancelOrder', docs)).toEqual(
        docs.rest['OrderController.cancelOrder'],
      );
      expect(restRouteForOperation('OrderController_cancelOrder_v2', docs)).toEqual(
        docs.rest['OrderController.cancelOrder'],
      );
      expect(restRouteForOperation('CoreProxyController_proxy_get', docs)).toEqual(
        docs.rest['CoreProxyController.proxy'],
      );
      expect(restRouteForOperation('CoreProxyController_proxy_get_v1', docs)).toEqual(
        docs.rest['CoreProxyController.proxy'],
      );
      expect(restRouteForOperation('CoreProxyController_proxy_v1_get', docs)).toEqual(
        docs.rest['CoreProxyController.proxy'],
      );
    });

    it('matches controller names containing underscores', () => {
      const customDocs = makeOperationErrorDocs();
      customDocs.rest['My_Order_Controller.cancel_order'] = {
        method: 'POST',
        path: 'cancel',
        codes: ['DOC_1001'],
      };
      expect(
        restRouteForOperation('My_Order_Controller_cancel_order_v1', customDocs),
      ).toEqual(customDocs.rest['My_Order_Controller.cancel_order']);
    });

    it('returns undefined for unknown or separator-less operationIds', () => {
      expect(restRouteForOperation('UnknownController_foo', docs)).toBeUndefined();
      expect(restRouteForOperation('NoUnderscore', docs)).toBeUndefined();
    });
  });

  describe('errorExample', () => {
    it('formats fixed status, unfixed status (defaults to 500), and unknown HTTP status codes', () => {
      configureErrorDocsServiceName('SVC');
      expect(
        errorExample({ code: 'DOC_1001', status: 404, message: 'Not found' }, '/v1/docs'),
      ).toMatchObject({
        from: 'SVC',
        url: '/v1/docs',
        isSuccess: false,
        response: {
          data: {
            statusCode: 404,
            httpStatus: 'NOT_FOUND',
            message: 'Not found',
            devKey: 'DOC_1001',
          },
        },
      });

      expect(
        errorExample({ code: 'COMMON_1001', status: null, message: '' }, '/v1/docs'),
      ).toMatchObject({
        response: {
          data: {
            statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            httpStatus: 'INTERNAL_SERVER_ERROR',
          },
        },
      });

      expect(
        errorExample({ code: 'CUSTOM_499', status: 499, message: 'Client closed' }, '/v1/docs'),
      ).toMatchObject({
        response: {
          data: {
            statusCode: 499,
            httpStatus: '499',
          },
        },
      });
    });
  });

  describe('restErrorResponses', () => {
    it('groups codes by status, puts null status under default, and escapes pipe in markdown', () => {
      const docs = makeOperationErrorDocs();
      const responses = restErrorResponses(
        docs.rest['OrderController.cancelOrder'],
        docs,
        '/v1/order/cancel-order',
      );
      expect(Object.keys(responses)).toEqual(['400', '404', 'default']);
      expect(responses['404'].description).toContain('404 NOT_FOUND');
      expect(responses['404'].description).toContain('DOC_1001');
      expect(responses['404'].description).toContain('دسته \\| برچسب');
      expect(responses['default'].description).toContain('COMMON_1001');
    });
  });

  describe('applyOperationErrorDocsToSwagger', () => {
    it('replaces 4xx/5xx/default responses, preserves 2xx, and registers schema once', () => {
      const docs = makeOperationErrorDocs();
      const document: OpenAPIObject = {
        openapi: '3.0.0',
        info: { title: 'Test', version: '1.0' },
        paths: {
          '/v1/order/cancel': {
            post: {
              operationId: 'OrderController_cancelOrder_v1',
              responses: {
                '200': { description: 'OK' },
                '400': { description: 'Old 400' },
                '500': { description: 'Old 500' },
                default: { description: 'Old default' },
              },
            },
          },
          '/v1/health': {
            get: {
              operationId: 'HealthController_check',
              responses: {
                '200': { description: 'OK' },
                '503': { description: 'Unhealthy' },
              },
            },
          },
        },
      };

      const result = applyOperationErrorDocsToSwagger(document, docs);
      expect(result).toBe(document);

      const postResponses = document.paths['/v1/order/cancel'].post!.responses;
      expect(postResponses['200']).toEqual({ description: 'OK' });
      expect(postResponses['500']).toBeUndefined();
      expect(postResponses['404']).toBeDefined();
      expect(postResponses['default']).toBeDefined();

      // Unknown route kept untouched
      expect(document.paths['/v1/health'].get!.responses['503']).toEqual({
        description: 'Unhealthy',
      });

      expect(document.components?.schemas?.[GATEWAY_ERROR_RESPONSE_SCHEMA]).toBeDefined();
    });

    it('handles missing paths, missing operation.responses, and routes with empty codes safely', () => {
      const docs = makeOperationErrorDocs();
      docs.rest['EmptyController.ping'] = { method: 'GET', path: 'ping', codes: [] };

      const emptyDoc = {
        openapi: '3.0.0',
        info: { title: 'Empty', version: '1.0' },
        paths: undefined as unknown as OpenAPIObject['paths'],
      } as OpenAPIObject;
      expect(() => applyOperationErrorDocsToSwagger(emptyDoc, docs)).not.toThrow();
      expect(emptyDoc.components).toBeUndefined();

      const noResponsesDoc: OpenAPIObject = {
        openapi: '3.0.0',
        info: { title: 'NoResp', version: '1.0' },
        paths: {
          '/ping': {
            get: {
              operationId: 'EmptyController_ping',
              responses: undefined as unknown as Record<string, never>,
            },
          },
        },
      };
      expect(() => applyOperationErrorDocsToSwagger(noResponsesDoc, docs)).not.toThrow();
      expect(noResponsesDoc.components).toBeUndefined();
    });
  });
});
