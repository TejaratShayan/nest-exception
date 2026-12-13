import { Injectable } from '@nestjs/common';

import { IsNegativeFa } from '../../decorators/class-validator/is-negative.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsNegativeOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsNegativeAdapter implements IValidatorAdapter<IsNegativeOptions> {
  readonly type = ValidatorType.IS_NEGATIVE;

  create(
    _options: IsNegativeOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsNegativeFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
