import { Injectable } from '@nestjs/common';

import { IsSlug } from '../../decorators/class-validator/is-slug.decorator';
import { IValidatorAdapter } from '../contracts/validator-adapter.interface';
import { ValidationContext } from '../contracts/validator-context.interface';
import { IsSlugOptions } from '../contracts/validator-options.interface';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class IsSlugAdapter implements IValidatorAdapter<IsSlugOptions> {
  readonly type = ValidatorType.IS_SLUG;

  create(
    _options: IsSlugOptions,
    context: ValidationContext,
  ): PropertyDecorator {
    return IsSlug({
      ...context.validationOptions,
      message: context.validationOptions?.message ?? context.customMessage,
      context: {
        devKey: context.devKey,
        ...context.validationOptions?.context,
      },
    });
  }
}
