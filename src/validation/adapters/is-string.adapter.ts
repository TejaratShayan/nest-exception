import { Injectable } from '@nestjs/common';

import { IsStringFa } from '../../decorators/class-validator/is-string.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsStringOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsStringAdapter implements IValidatorAdapter<IsStringOptions> {
  readonly type = ValidatorType.IS_STRING;

  create(
    _options: IsStringOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsStringFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
