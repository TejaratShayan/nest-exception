import { Injectable } from '@nestjs/common';

import { IsNationalIdFa } from '../../decorators/class-validator/is-national-id.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsNationalIdOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsNationalIdAdapter implements IValidatorAdapter<IsNationalIdOptions> {
  readonly type = ValidatorType.IS_NATIONAL_ID;

  create(
    _options: IsNationalIdOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsNationalIdFa({
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
