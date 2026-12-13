import { Injectable } from '@nestjs/common';

import { IsEmailFa } from '../../decorators/class-validator/is-email.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsEmailOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsEmailAdapter implements IValidatorAdapter<IsEmailOptions> {
  readonly type = ValidatorType.IS_EMAIL;

  create(
    _options: IsEmailOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsEmailFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
