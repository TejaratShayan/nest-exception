import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { ArrayMinSize, ValidationOptions } from 'class-validator';

export function ArrayMinSizeFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  min: number;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options, min } = args;
  return ArrayMinSize(min, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.ArrayMinSize,
      fieldName,
      min,
    ),
    context: { devKey, ...options?.context },
  });
}
