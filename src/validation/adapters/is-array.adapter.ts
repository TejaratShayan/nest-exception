import { Injectable } from '@nestjs/common';

import { IsArrayFa } from '../../decorators/class-validator/is-array.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsArrayOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsArrayAdapter implements IValidatorAdapter<IsArrayOptions> {
  readonly type = ValidatorType.IS_ARRAY;

  create(
    _options: IsArrayOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsArrayFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
