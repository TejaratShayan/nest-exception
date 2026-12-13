import { Injectable } from '@nestjs/common';

import { MatchesFa } from '../../decorators/class-validator/matches.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { MatchesOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class MatchesAdapter implements IValidatorAdapter<MatchesOptions> {
  readonly type = ValidatorType.MATCHES;

  create(
    options: MatchesOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return MatchesFa({
      pattern: options.pattern,
      fieldName: context.fieldName,
      devKey: context.devKey,
      customMessage: context.customMessage,
      options: context.validationOptions,
    });
  }
}
