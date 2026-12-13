import { Injectable } from '@nestjs/common';

import { IsUUIDFa } from '../../decorators/class-validator/is-uuid.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsUUIDOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsUUIDAdapter implements IValidatorAdapter<IsUUIDOptions> {
  readonly type = ValidatorType.IS_UUID;

  create(
    _options: IsUUIDOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsUUIDFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
