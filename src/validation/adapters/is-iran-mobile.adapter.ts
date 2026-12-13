import { Injectable } from '@nestjs/common';

import { IsIranMobileFa } from '../../decorators/class-validator/is-iran-mobile.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsIranMobileOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsIranMobileAdapter implements IValidatorAdapter<IsIranMobileOptions> {
  readonly type = ValidatorType.IS_IRAN_MOBILE;

  create(
    _options: IsIranMobileOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsIranMobileFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
