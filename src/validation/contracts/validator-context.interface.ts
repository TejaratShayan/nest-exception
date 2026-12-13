import { ValidationOptions } from 'class-validator';

export interface ValidationContext {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  validationOptions?: ValidationOptions;
}
