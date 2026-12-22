import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { Max, ValidationOptions } from 'class-validator';

export function MaxFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  maxValue: number;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options, maxValue } = args;
  return Max(maxValue, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.Max,
      fieldName,
      maxValue,
    ),
    context: { devKey, ...options?.context },
  });
}
