import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { Length, ValidationOptions } from 'class-validator';

export function LengthFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  min: number;
  max?: number;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options, max, min } = args;
  return Length(min, max, {
    message: faMessage(
      customMessage ? customMessage : FaMessageTranslate.Length,
      fieldName,
      min,
      max,
    ),
    context: { devKey, ...options?.context },
    ...options,
  });
}
