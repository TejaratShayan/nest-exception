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
  const defaultTemplate =
    max === undefined ? FaMessageTranslate.MinLength : FaMessageTranslate.Length;
  return Length(min, max, {
    ...options,
    message:
      options?.message ??
      faMessage(
        customMessage ? customMessage : defaultTemplate,
        fieldName,
        min,
        max,
      ),
    context: { devKey, ...options?.context },
  });
}
