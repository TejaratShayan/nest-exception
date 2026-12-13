import { Injectable } from '@nestjs/common';

import { ArrayMinSizeFa } from '../../decorators/class-validator/array-min-size.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { ArrayMinSizeOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class ArrayMinSizeAdapter implements IValidatorAdapter<ArrayMinSizeOptions> {
  readonly type = ValidatorType.ARRAY_MIN_SIZE;

  create(
    options: ArrayMinSizeOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return ArrayMinSizeFa({
      min: options.min,
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
