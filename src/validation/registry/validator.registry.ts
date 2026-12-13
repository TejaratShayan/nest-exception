import { Injectable } from '@nestjs/common';

import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidatorOptionsMap } from '../contracts/validator-options.interface';
import { ValidatorType } from './validator.types';

@Injectable()
export class ValidatorRegistry {
  private readonly adapters = new Map<
    ValidatorType,
    IValidatorAdapter<unknown>
  >();

  register(adapter: IValidatorAdapter<unknown>): void {
    this.adapters.set(adapter.type, adapter);
  }

  resolve<T extends ValidatorType>(
    type: T,
  ): IValidatorAdapter<ValidatorOptionsMap[T]> {
    const adapter = this.adapters.get(type);
    if (!adapter) {
      throw new Error(`No validator adapter registered for type: ${type}`);
    }
    return adapter as IValidatorAdapter<ValidatorOptionsMap[T]>;
  }
}
