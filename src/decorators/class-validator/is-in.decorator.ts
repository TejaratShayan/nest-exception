import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsIn, ValidationOptions } from 'class-validator';

export function IsInFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  values: any[];
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options, values } = args;
  return IsIn(values, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.IsIn,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
