import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsDate, ValidationOptions } from 'class-validator';

export function IsDateFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;
  return IsDate({
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.IsDate,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
