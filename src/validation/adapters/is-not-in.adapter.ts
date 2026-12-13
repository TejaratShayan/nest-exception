import { Injectable } from '@nestjs/common';

import { IsNotInFa } from '../../decorators/class-validator/is-not-in.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsNotInOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsNotInAdapter implements IValidatorAdapter<IsNotInOptions> {
  readonly type = ValidatorType.IS_NOT_IN;

  create(
    options: IsNotInOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsNotInFa({
      values: options.values,
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
