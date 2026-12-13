import { Injectable } from '@nestjs/common';

import { MinLengthFa } from '../../decorators/class-validator/min-length.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { MinLengthOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class MinLengthAdapter implements IValidatorAdapter<MinLengthOptions> {
  readonly type = ValidatorType.MIN_LENGTH;

  create(
    options: MinLengthOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return MinLengthFa({
      min: options.min,
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
