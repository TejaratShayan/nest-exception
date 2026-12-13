import { Injectable } from '@nestjs/common';

import { IsDateStringFa } from '../../decorators/class-validator/is-date-string.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsDateStringOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsDateStringAdapter implements IValidatorAdapter<IsDateStringOptions> {
  readonly type = ValidatorType.IS_DATE_STRING;

  create(
    _options: IsDateStringOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsDateStringFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
