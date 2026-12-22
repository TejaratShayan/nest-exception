import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { ArrayNotEmpty, ValidationOptions } from 'class-validator';

export function ArrayNotEmptyFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;
  return ArrayNotEmpty({
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.ArrayNotEmpty,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
