import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsEmail, ValidationOptions } from 'class-validator';

export function IsEmailFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;
  return IsEmail(undefined, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.IsEmail,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
