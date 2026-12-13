import { HttpStatus } from '@nestjs/common';
import { NestInfraBaseException } from './base.exception';
import type { DevKey } from './error-code.types';

export class NestInfraValidationException<TKey extends DevKey = DevKey> extends NestInfraBaseException<TKey> {
  constructor(args: { message: string; devKey: TKey; propertyKey: string }) {
    super({ ...args, httpStatus: HttpStatus.BAD_REQUEST });
  }
}
