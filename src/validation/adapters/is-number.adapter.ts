import { Injectable } from '@nestjs/common';

import { IsNumberFa } from '../../decorators/class-validator/is-number.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { EmptyOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsNumberAdapter implements IValidatorAdapter<EmptyOptions> {
  readonly type = ValidatorType.IS_NUMBER;

  create(
    _options: EmptyOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsNumberFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
