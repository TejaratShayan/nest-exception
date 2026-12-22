import { HttpException, HttpStatus } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { BaseExceptionOptions, DevKey, ExceptionResponse } from './error-code.types';

export type TraceIdResolver = () => string | undefined;

/** Configure once at application startup; the resolver reads the host's current request context. */
let traceIdResolver: TraceIdResolver = () => undefined;

export function configureExceptionTraceIdResolver(resolver: TraceIdResolver): void {
  traceIdResolver = resolver;
}

export class NestInfraBaseException<TKey extends DevKey = DevKey> extends HttpException {
  readonly traceId: string;

  constructor({ message, httpStatus, devKey, data, propertyKey, traceId }: BaseExceptionOptions<TKey>) {
    const resolvedTraceId = traceId || traceIdResolver() || randomUUID();
    const response: ExceptionResponse<TKey> = {
      statusCode: httpStatus,
      httpStatus: HttpStatus[httpStatus] ?? String(httpStatus),
      ...(propertyKey && { propertyKey }),
      message,
      devKey,
      traceId: resolvedTraceId,
      ...(data && { details: data }),
    };
    super(response, httpStatus);
    this.traceId = resolvedTraceId;
  }
}

export { NestInfraBaseException as BaseException };
