import { Injectable } from '@nestjs/common';

import { IsBooleanFa } from '../../decorators/class-validator/is-boolean.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsBooleanOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsBooleanAdapter implements IValidatorAdapter<IsBooleanOptions> {
  readonly type = ValidatorType.IS_BOOLEAN;

  create(
    _options: IsBooleanOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsBooleanFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
