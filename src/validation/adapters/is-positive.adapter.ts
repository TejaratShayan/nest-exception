import { Injectable } from '@nestjs/common';

import { IsPositiveFa } from '../../decorators/class-validator/is-positive.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsPositiveOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsPositiveAdapter implements IValidatorAdapter<IsPositiveOptions> {
  readonly type = ValidatorType.IS_POSITIVE;

  create(
    _options: IsPositiveOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsPositiveFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
