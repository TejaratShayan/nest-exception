import { Injectable } from '@nestjs/common';

import { IsDefinedFa } from '../../decorators/class-validator/is-defined.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsDefinedOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsDefinedAdapter implements IValidatorAdapter<IsDefinedOptions> {
  readonly type = ValidatorType.IS_DEFINED;

  create(
    _options: IsDefinedOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsDefinedFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
