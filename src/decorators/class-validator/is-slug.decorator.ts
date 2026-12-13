import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

const SLUG_REGEX = /^[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)*$/;

export function IsSlug(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string | symbol) {
    registerDecorator({
      name: 'IsSlug',
      target: object.constructor,
      propertyName: String(propertyName),
      options: validationOptions,
      validator: {
        validate(value: unknown, _args: ValidationArguments) {
          if (typeof value !== 'string') {
            return false;
          }
          return SLUG_REGEX.test(value);
        },
        defaultMessage(_args: ValidationArguments) {
          return `${String(propertyName)} must be a valid slug`;
        },
      },
    });
  };
}
