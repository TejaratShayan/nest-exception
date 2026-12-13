import { ValidatorType } from '../registry/validator.types';
import { ValidationContext } from './validator-context.interface';

export interface IValidatorAdapter<TOptions = unknown> {
  readonly type: ValidatorType;

  create(options: TOptions, context: ValidationContext): PropertyDecorator;
}
