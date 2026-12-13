import { Injectable } from '@nestjs/common';

import { MaxFa } from '../../decorators/class-validator/max.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { MaxOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class MaxAdapter implements IValidatorAdapter<MaxOptions> {
  readonly type = ValidatorType.MAX;

  create(options: MaxOptions, context: ValidationContext): PropertyDecorator {
    return MaxFa({
      maxValue: options.maxValue,
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
