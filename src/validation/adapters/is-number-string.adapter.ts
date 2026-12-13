import { Injectable } from '@nestjs/common';

import { IsNumberStringFa } from '../../decorators/class-validator/is-number-string.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsNumberStringOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsNumberStringAdapter implements IValidatorAdapter<IsNumberStringOptions> {
  readonly type = ValidatorType.IS_NUMBER_STRING;

  create(
    _options: IsNumberStringOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsNumberStringFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
