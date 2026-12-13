import { Injectable } from '@nestjs/common';

import { IsBusinessNationalCodeFa } from '../../decorators/class-validator/is-business-national-code.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsBusinessNationalCodeOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsBusinessNationalCodeAdapter implements IValidatorAdapter<IsBusinessNationalCodeOptions> {
  readonly type = ValidatorType.IS_BUSINESS_NATIONAL_CODE;

  create(
    _options: IsBusinessNationalCodeOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsBusinessNationalCodeFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
