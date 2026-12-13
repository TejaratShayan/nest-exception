import { Injectable } from '@nestjs/common';

import { IsUrlFa } from '../../decorators/class-validator/is-url.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsUrlOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsUrlAdapter implements IValidatorAdapter<IsUrlOptions> {
  readonly type = ValidatorType.IS_URL;

  create(
    _options: IsUrlOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsUrlFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
