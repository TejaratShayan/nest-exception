import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { Matches, ValidationOptions } from 'class-validator';

export function IsIranMobileFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;

  const pattern = /^09\d{9}$/;

  return Matches(pattern, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ?? FaMessageTranslate.iranPhoneFormat,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
