import { ValidatorType } from '../registry/validator.types';
import { ValidationContext } from './validator-context.interface';
import { ValidatorOptionsMap } from './validator-options.interface';

export interface ValidatorDefinition<T extends ValidatorType = ValidatorType> {
  type: T;
  options: ValidatorOptionsMap[T];
  context?: Partial<ValidationContext>;
}
