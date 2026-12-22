import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsEnum, ValidationOptions } from 'class-validator';

export function IsEnumFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  enumObj: object;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options, enumObj } = args;
  return IsEnum(enumObj, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.IsEnum,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
