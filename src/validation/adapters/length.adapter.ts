import { Injectable } from '@nestjs/common';

import { LengthFa } from '../../decorators/class-validator/length.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { LengthOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class LengthAdapter implements IValidatorAdapter<LengthOptions> {
  readonly type = ValidatorType.LENGTH;

  create(
    options: LengthOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return LengthFa({
      min: options.min,
      max: options.max,
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
