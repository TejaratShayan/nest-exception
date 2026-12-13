import { Injectable } from '@nestjs/common';

import { MaxLengthFa } from '../../decorators/class-validator/max-length.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { MaxLengthOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class MaxLengthAdapter implements IValidatorAdapter<MaxLengthOptions> {
  readonly type = ValidatorType.MAX_LENGTH;

  create(
    options: MaxLengthOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return MaxLengthFa({
      max: options.max,
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
