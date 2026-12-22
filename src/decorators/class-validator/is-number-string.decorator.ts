import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsNumberString, ValidationOptions } from 'class-validator';

export function IsNumberStringFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;
  return IsNumberString(
    { no_symbols: true },
    {
      ...options,
      message: options?.message ?? faMessage(
        customMessage ? customMessage : FaMessageTranslate.IsNumberString,
        fieldName,
      ),
      context: { devKey, ...options?.context },
    },
  );
}
