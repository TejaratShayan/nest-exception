import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { MaxLength, ValidationOptions } from 'class-validator';

export function MaxLengthFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  max: number;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options, max } = args;
  return MaxLength(max, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.MaxLength,
      fieldName,
      max,
    ),
    context: { devKey, ...options?.context },
  });
}
