import { Injectable } from '@nestjs/common';

import { IsIntFa } from '../../decorators/class-validator/is-int.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsIntOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsIntAdapter implements IValidatorAdapter<IsIntOptions> {
  readonly type = ValidatorType.IS_INT;

  create(
    _options: IsIntOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsIntFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
