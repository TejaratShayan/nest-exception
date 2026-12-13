import { Injectable } from '@nestjs/common';

import { IsEnumFa } from '../../decorators/class-validator/is-enum.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsEnumOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsEnumAdapter implements IValidatorAdapter<IsEnumOptions> {
  readonly type = ValidatorType.IS_ENUM;

  create(
    options: IsEnumOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsEnumFa({
      enumObj: options.enumObj,
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
