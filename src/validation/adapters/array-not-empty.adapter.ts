import { Injectable } from '@nestjs/common';

import { ArrayNotEmptyFa } from '../../decorators/class-validator/array-not-empty.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { ArrayNotEmptyOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class ArrayNotEmptyAdapter implements IValidatorAdapter<ArrayNotEmptyOptions> {
  readonly type = ValidatorType.ARRAY_NOT_EMPTY;

  create(
    _options: ArrayNotEmptyOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return ArrayNotEmptyFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
