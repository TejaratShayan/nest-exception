import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsDefined, ValidationOptions } from 'class-validator';

export function IsDefinedFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options } = args;
  return IsDefined({
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.IsDefined,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
