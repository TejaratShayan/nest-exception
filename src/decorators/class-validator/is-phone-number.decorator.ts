import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsPhoneNumber, ValidationOptions } from 'class-validator';

export function IsPhoneNumberFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;
  return IsPhoneNumber('IR', {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.IsPhoneNumber,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
