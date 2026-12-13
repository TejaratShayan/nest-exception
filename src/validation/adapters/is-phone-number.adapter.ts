import { Injectable } from '@nestjs/common';

import { IsPhoneNumberFa } from '../../decorators/class-validator/is-phone-number.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsPhoneNumberOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsPhoneNumberAdapter implements IValidatorAdapter<IsPhoneNumberOptions> {
  readonly type = ValidatorType.IS_PHONE_NUMBER;

  create(
    _options: IsPhoneNumberOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsPhoneNumberFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
