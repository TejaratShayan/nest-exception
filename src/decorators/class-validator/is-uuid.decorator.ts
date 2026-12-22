import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsUUID, ValidationOptions } from 'class-validator';

export function IsUUIDFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  options?: ValidationOptions;
  /**
   * Which UUID version is accepted. `'4'` when absent, as before. Use `'all'` for an id that the
   * database made and that may not be a version 4 (a migrated row, a version 7 id): a strict
   * version would refuse a real id that the same API handed out a moment ago.
   */
  version?: Parameters<typeof IsUUID>[0];
}) {
  const { fieldName, devKey, customMessage, options, version = '4' } = args;
  return IsUUID(version, {
    ...options,
    message: options?.message ?? faMessage(
      customMessage ? customMessage : FaMessageTranslate.IsUUID,
      fieldName,
    ),
    context: { devKey, ...options?.context },
  });
}
