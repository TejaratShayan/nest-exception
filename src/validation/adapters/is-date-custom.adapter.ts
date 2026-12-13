import { Injectable } from '@nestjs/common';

import { IsDateCustomFa } from '../../decorators/class-validator/is-date-custom-fa.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsDateCustomOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsDateCustomAdapter implements IValidatorAdapter<IsDateCustomOptions> {
  readonly type = ValidatorType.IS_DATE_CUSTOM;

  create(
    options: IsDateCustomOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsDateCustomFa({
      isRequired: options.isRequired,
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
