import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { ValidateBy, ValidationOptions } from 'class-validator';

export function IsNationalCodeFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;
  return ValidateBy(
    {
      name: 'IsNationalCodeFa',
      validator: {
        validate(value: unknown): boolean {
          if (!value || typeof value !== 'string' || !/^\d{10}$/.test(value)) {
            return false;
          }

          if (/^(\d)\1{9}$/.test(value)) {
            return false;
          }

          const chars = value.split('').map(Number);
          let sum = 0;

          for (let i = 0; i < 9; i++) {
            sum += chars[i] * (10 - i);
          }

          const remainder = sum % 11;
          const checkDigit = remainder < 2 ? remainder : 11 - remainder;

          return chars[9] === checkDigit;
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
          if (args.value.length !== 10) {
            return faMessage(FaMessageTranslate.ExactLength, fieldName, 10);
          }
          return faMessage(
            customMessage ?? FaMessageTranslate.nationalCode,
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
