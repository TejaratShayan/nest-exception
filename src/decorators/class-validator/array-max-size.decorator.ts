import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { ArrayMaxSize, ValidationOptions } from 'class-validator';

export function ArrayMaxSizeFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  max: number;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options, max } = args;
  return ArrayMaxSize(max, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.ArrayMaxSize,
      fieldName,
      max,
    ),
    context: { devKey, ...options?.context },
  });
}
