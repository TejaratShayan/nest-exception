import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsUrl, ValidationOptions } from 'class-validator';

export function IsUrlFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;
  return IsUrl(undefined, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.IsUrl,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
