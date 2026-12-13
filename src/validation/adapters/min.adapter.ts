import { Injectable } from '@nestjs/common';

import { MinFa } from '../../decorators/class-validator/min.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { MinOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class MinAdapter implements IValidatorAdapter<MinOptions> {
  readonly type = ValidatorType.MIN;

  create(options: MinOptions, context: ValidationContext): PropertyDecorator {
    return MinFa({
      minValue: options.minValue,
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
