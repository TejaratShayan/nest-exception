import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { ValidateBy, ValidationOptions } from 'class-validator';

export function IsBusinessNationalCodeFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;

  return ValidateBy(
    {
      name: 'IsBusinessNationalCodeFa',
      validator: {
        validate(value: unknown): boolean {
          if (!value || typeof value !== 'string' || value.length !== 11) {
            return false;
          }

          const chars = value.split('');
          const controlNum = +(chars.pop() || '0');
          const numbers = chars.map((d) => +d);
          const x = numbers[chars.length - 1] + 2;
          const coefficients = [29, 27, 23, 19, 17, 29, 27, 23, 19, 17];
          let result =
            numbers.reduce((a, b, i) => (b + x) * coefficients[i] + a, 0) % 11;

          if (result === 10) {
            result = 0;
          }

          return result === controlNum;
        },
        defaultMessage(args) {
          if (!args) return faMessage(FaMessageTranslate.IsNotEmpty, fieldName);
          if (!args.value) {
            return faMessage(FaMessageTranslate.IsNotEmpty, fieldName);
          }
          if (typeof args.value !== 'string') {
            if (isNaN(Number(args.value))) {
              return faMessage(FaMessageTranslate.IsNumberString, fieldName);
            }
          }
          if (args.value.length !== 11) {
            return faMessage(FaMessageTranslate.ExactLength, fieldName, 11);
          }
          return faMessage(
            customMessage ?? FaMessageTranslate.businessNationalCode,
            fieldName,
          );
        },
      },
    },
    {
      context: { devKey, ...options?.context },
      ...options,
    },
  );
}
