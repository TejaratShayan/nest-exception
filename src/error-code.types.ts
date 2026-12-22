import type { HttpStatus } from '@nestjs/common';

export type DevKey = string;

export interface ErrorCodeDefinition {
  message: string;
  status: HttpStatus;
}

/** Complete mapping for every member of an application's string enum. */
export type ErrorCodeMap<TKey extends DevKey = DevKey> = Record<TKey, ErrorCodeDefinition>;

export interface BaseExceptionOptions<TKey extends DevKey = DevKey> {
  message: string;
  httpStatus: HttpStatus;
  devKey: TKey;
  data?: object;
  propertyKey?: string;
  traceId?: string;
}

export interface ExceptionResponse<TKey extends DevKey = DevKey> {
  statusCode: HttpStatus;
  httpStatus: string;
  message: string;
  devKey: TKey;
  traceId: string;
  propertyKey?: string;
  details?: object;
}

/** Preserves literal keys and verifies the definition shape at compile time. */
export function defineErrorCodes<T extends ErrorCodeMap>(codes: T): T {
  return codes;
}

/** Check actual string values across enums; pass each enum exactly once. */
export function assertUniqueErrorCodeDefinitions(groups: Record<string, Record<string, string>>): void {
  const seen = new Map<string, string>();
  for (const [group, members] of Object.entries(groups)) {
    if (!members || typeof members !== 'object') {
      throw new Error('Invalid DevKey group: ' + group);
    }
    for (const [member, code] of Object.entries(members)) {
      if (typeof code !== 'string' || code.trim() === '') {
        throw new Error('Invalid DevKey: ' + group + '.' + member);
      }
      const location = group + '.' + member;
      const previous = seen.get(code);
      if (previous !== undefined) {
        throw new Error('Duplicate DevKey value ' + code + ': ' + previous + ' and ' + location);
      }
      seen.set(code, location);
    }
  }
}
