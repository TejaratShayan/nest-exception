import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { Matches, ValidationOptions } from 'class-validator';

export function MatchesFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  pattern: RegExp;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, options, pattern } = args;
  return Matches(pattern, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.Matches,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
