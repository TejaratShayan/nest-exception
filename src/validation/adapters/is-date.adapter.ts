import { Injectable } from '@nestjs/common';

import { IsDateFa } from '../../decorators/class-validator/is-date.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsDateOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsDateAdapter implements IValidatorAdapter<IsDateOptions> {
  readonly type = ValidatorType.IS_DATE;

  create(
    _options: IsDateOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsDateFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
