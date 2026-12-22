import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { MinLength, ValidationOptions } from 'class-validator';

export function MinLengthFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  min: number;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options, min } = args;
  return MinLength(min, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.MinLength,
      fieldName,
      min,
    ),
    context: { devKey, ...options?.context },
  });
}
