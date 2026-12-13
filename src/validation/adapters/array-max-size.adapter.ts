import { Injectable } from '@nestjs/common';

import { ArrayMaxSizeFa } from '../../decorators/class-validator/array-max-size.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { ArrayMaxSizeOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class ArrayMaxSizeAdapter implements IValidatorAdapter<ArrayMaxSizeOptions> {
  readonly type = ValidatorType.ARRAY_MAX_SIZE;

  create(
    options: ArrayMaxSizeOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return ArrayMaxSizeFa({
      max: options.max,
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
