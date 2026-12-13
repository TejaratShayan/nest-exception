import { Injectable } from '@nestjs/common';

import { ValidationContext } from '../contracts/validator-context.interface';
import { ValidatorDefinition } from '../contracts/validator-definition.interface';
import { ValidatorOptionsMap } from '../contracts/validator-options.interface';
import { ValidatorRegistry } from '../registry/validator.registry';
import { ValidatorType } from '../registry/validator.types';

@Injectable()
export class RuntimeValidatorBuilder {
  constructor(private readonly registry: ValidatorRegistry) {}

  apply(
    target: object,
    propertyKey: string | symbol,
    validators: ValidatorDefinition[],
    context: ValidationContext,
  ): void {
    for (const def of validators) {
      const adapter = this.registry.resolve(def.type);
      const mergedContext: ValidationContext = {
        ...context,
        ...def.context,
      };
      const decorator = adapter.create(
        def.options as ValidatorOptionsMap[ValidatorType],
        mergedContext,
      );
      decorator(target, propertyKey);
    }
  }
}
