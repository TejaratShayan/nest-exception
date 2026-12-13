import { Injectable } from '@nestjs/common';

import { IsInFa } from '../../decorators/class-validator/is-in.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsInOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsInAdapter implements IValidatorAdapter<IsInOptions> {
  readonly type = ValidatorType.IS_IN;

  create(options: IsInOptions, context: ValidationContext): PropertyDecorator {
    return IsInFa({
      values: options.values,
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
