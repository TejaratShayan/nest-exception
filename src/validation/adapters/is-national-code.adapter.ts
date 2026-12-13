import { Injectable } from '@nestjs/common';

import { IsNationalCodeFa } from '../../decorators/class-validator/is-national-code.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsNationalCodeOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsNationalCodeAdapter implements IValidatorAdapter<IsNationalCodeOptions> {
  readonly type = ValidatorType.IS_NATIONAL_CODE;

  create(
    _options: IsNationalCodeOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsNationalCodeFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
