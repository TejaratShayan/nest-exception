import { Injectable } from '@nestjs/common';

import { IsEmptyFa } from '../../decorators/class-validator/is-empty.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsEmptyOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsEmptyAdapter implements IValidatorAdapter<IsEmptyOptions> {
  readonly type = ValidatorType.IS_EMPTY;

  create(
    _options: IsEmptyOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsEmptyFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
