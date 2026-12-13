import { Injectable } from '@nestjs/common';

import { IsNotEmptyFa } from '../../decorators/class-validator/is-not-empty.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsNotEmptyOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsNotEmptyAdapter implements IValidatorAdapter<IsNotEmptyOptions> {
  readonly type = ValidatorType.IS_NOT_EMPTY;

  create(
    _options: IsNotEmptyOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsNotEmptyFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
