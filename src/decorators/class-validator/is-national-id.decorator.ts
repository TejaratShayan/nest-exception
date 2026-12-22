import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { ValidateBy, ValidationOptions } from 'class-validator';

export function IsNationalIdFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;

  return ValidateBy(
    {
      name: 'IsNationalIdFa',
      validator: {
        validate(value: unknown): boolean {
          if (!value || typeof value !== 'string' || !/^\d{10,11}$/.test(value)) {
            return false;
          }

          if (value.length === 11) {
            const chars = value.split('');
            const controlNum = +(chars.pop() || '0');
            const numbers = chars.map((d) => +d);
            const x = numbers[chars.length - 1] + 2;
            const coefficients = [29, 27, 23, 19, 17, 29, 27, 23, 19, 17];
            let result =
              numbers.reduce((a, b, i) => (b + x) * coefficients[i] + a, 0) %
              11;
            if (result === 10) result = 0;
            return result === controlNum;
          }

          if (value.length === 10) {
            if (/^(\d)\1{9}$/.test(value)) return false;
            const chars = value.split('').map(Number);
            let sum = 0;
            for (let i = 0; i < 9; i++) {
              sum += chars[i] * (10 - i);
            }
            const remainder = sum % 11;
            const checkDigit = remainder < 2 ? remainder : 11 - remainder;
            return chars[9] === checkDigit;
          }

          return false;
        },
        defaultMessage(args) {
          if (!args || args.value === null || args.value === undefined || args.value === '') {
            return faMessage(FaMessageTranslate.IsNotEmpty, fieldName);
          }
          if (typeof args.value !== 'string') {
            return faMessage(FaMessageTranslate.IsString, fieldName);
          }
          if (!/^\d+$/.test(args.value)) {
            return faMessage(FaMessageTranslate.IsNumberString, fieldName);
          }
          if (args.value.length > 11 || args.value.length < 10) {
            return faMessage(FaMessageTranslate.Length, fieldName, 10, 11);
          }
          return faMessage(
            customMessage ?? FaMessageTranslate.nationalId,
            fieldName,
          );
        },
      },
    },
    {
      ...options,
      context: { devKey, ...options?.context },
    },
  );
}
