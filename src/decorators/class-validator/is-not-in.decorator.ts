import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsNotIn, ValidationOptions } from 'class-validator';

export function IsNotInFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  values: any[];
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options, values } = args;
  return IsNotIn(values, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.IsNotIn,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
