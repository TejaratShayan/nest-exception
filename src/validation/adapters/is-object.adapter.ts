import { Injectable } from '@nestjs/common';

import { IsObjectFa } from '../../decorators/class-validator/is-object.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsObjectOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsObjectAdapter implements IValidatorAdapter<IsObjectOptions> {
  readonly type = ValidatorType.IS_OBJECT;

  create(
    _options: IsObjectOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsObjectFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
