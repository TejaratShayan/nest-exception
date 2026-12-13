import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsString, ValidationOptions } from 'class-validator';

export function IsStringFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;
  return IsString({
    message: faMessage(
      customMessage ? customMessage : FaMessageTranslate.IsString,
      fieldName,
    ),
    context: { devKey, ...options?.context },
    ...options,
  });
}
