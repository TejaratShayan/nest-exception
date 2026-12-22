import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import {
  ValidateBy,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

function isValidDateObject(d: unknown): d is Date {
  return (
    (d instanceof Date ||
      Object.prototype.toString.call(d) === '[object Date]') &&
    !isNaN((d as Date).getTime())
  );
}

export function IsDateCustomFa(args: {
  fieldName: string;
  devKey: string;
  isRequired: boolean;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options, isRequired } = args;

  return ValidateBy(
    {
      name: 'IsDateCustomFa',
      validator: {
        validate(
          value: unknown,
          validationArguments?: ValidationArguments,
        ): boolean {
          const obj = validationArguments?.object as any;
          const prop = validationArguments?.property;
          const rawKey = prop ? `__raw_${prop}` : undefined;
          const raw = rawKey && obj ? obj[rawKey] : undefined;

          const checkValue = raw !== undefined ? raw : value;

          if (
            !isRequired &&
            (checkValue === null ||
              checkValue === undefined ||
              checkValue === '')
          ) {
            return true;
          }

          if (isValidDateObject(checkValue)) {
            return true;
          }
          if (typeof checkValue === 'string') {
            const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(checkValue);
            if (match) {
              const year = Number(match[1]);
              const month = Number(match[2]);
              const day = Number(match[3]);
              const parsed = new Date(Date.UTC(year, month - 1, day));
              return (
                isValidDateObject(parsed) &&
                parsed.getUTCFullYear() === year &&
                parsed.getUTCMonth() + 1 === month &&
                parsed.getUTCDate() === day
              );
            }
            return false;
          }
          return false;
        },

        defaultMessage(validationArguments?: ValidationArguments): string {
          const val = validationArguments?.value;
          if (isRequired) {
            if (val === null || val === undefined || val === '') {
              return faMessage(FaMessageTranslate.IsNotEmpty, fieldName);
            }
          }
          if (val) {
            if (typeof val !== 'string') {
              return faMessage(FaMessageTranslate.IsString, fieldName);
            }
            return faMessage(
              customMessage ?? FaMessageTranslate.IsDateStringCustom,
              fieldName,
            );
          }
          return faMessage(customMessage ?? FaMessageTranslate.IsDateStringCustom, fieldName);
        },
      },
    },
    {
      ...options,
      context: { devKey, ...options?.context },
    },
  );
}
