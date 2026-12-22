import { HttpStatus, HttpException } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { NestInfraBaseException, NestInfraValidationException, configureExceptionTraceIdResolver, defineErrorCodes, type ErrorCodeMap, assertUniqueErrorCodeDefinitions } from '../src';

enum PaymentErrorCode { PAY_1001 = 'PAY_1001', PAY_1002 = 'PAY_1002' }
const definitions: ErrorCodeMap<PaymentErrorCode> = {
  [PaymentErrorCode.PAY_1001]: { message: 'Not found', status: HttpStatus.NOT_FOUND },
  [PaymentErrorCode.PAY_1002]: { message: 'Invalid', status: HttpStatus.BAD_REQUEST },
};
const options = { message: definitions.PAY_1001.message, httpStatus: definitions.PAY_1001.status, devKey: PaymentErrorCode.PAY_1001 };
afterEach(() => configureExceptionTraceIdResolver(() => undefined));

describe('NestInfraBaseException', () => {
  it('preserves the Gateway response contract', () => {
    const e = new NestInfraBaseException({ ...options, data: { id: 1 }, propertyKey: 'id', traceId: 'request-1' });
    expect(e).toBeInstanceOf(HttpException);
    expect(e.getStatus()).toBe(404);
    expect(e.getResponse()).toEqual({ statusCode: 404, httpStatus: 'NOT_FOUND', message: 'Not found', devKey: 'PAY_1001', traceId: 'request-1', propertyKey: 'id', details: { id: 1 } });
    expect(e.traceId).toBe('request-1');
  });
  it('uses explicit traceId before context', () => {
    configureExceptionTraceIdResolver(() => 'context');
    expect(new NestInfraBaseException({ ...options, traceId: 'explicit' }).traceId).toBe('explicit');
  });
  it('keeps concurrent request traces isolated', async () => {
    const als = new AsyncLocalStorage<string>();
    configureExceptionTraceIdResolver(() => als.getStore());
    const traces = await Promise.all(['a', 'b'].map(id => als.run(id, async () => {
      await Promise.resolve();
      return new NestInfraBaseException(options).traceId;
    })));
    expect(traces).toEqual(['a', 'b']);
  });
  it('generates a UUID without request context', () => {
    const first = new NestInfraBaseException(options);
    expect(first.traceId).toMatch(/^[0-9a-f-]{36}$/);
    expect(first.traceId).not.toBe(new NestInfraBaseException(options).traceId);
    expect(first.getResponse()).not.toHaveProperty('details');
  });
  it('falls back when traceId or resolver returns empty string, and stringifies unknown HTTP status', () => {
    configureExceptionTraceIdResolver(() => '');
    const e = new NestInfraBaseException({
      message: 'custom',
      httpStatus: 499 as HttpStatus,
      devKey: PaymentErrorCode.PAY_1001,
      traceId: '',
    });
    expect(e.traceId).toMatch(/^[0-9a-f-]{36}$/);
    expect(e.getResponse()).toMatchObject({ statusCode: 499, httpStatus: '499' });
  });
  it('supports validation errors with HTTP 400', () => {
    const e = new NestInfraValidationException({ message: 'invalid', devKey: PaymentErrorCode.PAY_1002, propertyKey: 'amount' });
    expect(e).toBeInstanceOf(NestInfraBaseException);
    expect(e.getResponse()).toMatchObject({ statusCode: 400, propertyKey: 'amount', devKey: 'PAY_1002' });
  });
});
describe('error code definitions', () => {
  it('accepts distinct actual enum values', () => {
    expect(() => assertUniqueErrorCodeDefinitions({ PaymentErrorCode, Other: { A: 'OTHER_1' } })).not.toThrow();
  });
  it('rejects duplicate values across enums with different member names', () => {
    expect(() => assertUniqueErrorCodeDefinitions({ PaymentErrorCode, Other: { A: 'PAY_1001' } })).toThrow('Duplicate DevKey value PAY_1001');
  });
  it('rejects duplicate values inside an enum', () => {
    expect(() => assertUniqueErrorCodeDefinitions({ A: { X: 'X', Y: 'X' } })).toThrow('Duplicate DevKey value X');
  });
  it('rejects an empty key', () => {
    expect(() => assertUniqueErrorCodeDefinitions({ A: { X: '' } })).toThrow('Invalid DevKey');
  });
  it('rejects null/invalid group and preserves defineErrorCodes identity', () => {
    expect(() =>
      assertUniqueErrorCodeDefinitions({ A: null as unknown as Record<string, string> }),
    ).toThrow('Invalid DevKey group: A');
    expect(defineErrorCodes(definitions)).toBe(definitions);
  });
});
