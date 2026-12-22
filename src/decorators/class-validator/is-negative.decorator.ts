import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsNegative, ValidationOptions } from 'class-validator';

export function IsNegativeFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;
  return IsNegative({
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.IsNegative,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
