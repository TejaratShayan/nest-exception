import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { Min, ValidationOptions } from 'class-validator';

export function MinFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  minValue: number;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options, minValue } = args;
  return Min(minValue, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.Min,
      fieldName,
      minValue,
    ),
    context: { devKey, ...options?.context },
  });
}
