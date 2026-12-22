import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsNotEmpty, ValidationOptions } from 'class-validator';

export function IsNotEmptyFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;
  return IsNotEmpty({
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.IsNotEmpty,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
