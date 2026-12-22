import { FaMessageTranslate } from './fa-message.translate';
import { faMessage } from './fa-message.util';
import { IsNumber, ValidationOptions } from 'class-validator';

/**
 * The project's `IsNumber`: the value must be a finite number (no `NaN`, no `Infinity`, no
 * numeric string), refused with a Persian message and the given devKey.
 *
 * `maxDecimalPlaces` also refuses a number with more decimal places than that (class-validator's
 * own option), e.g. 4 for the plan reduction percentages. A GraphQL `Float` field already refuses
 * a non-number before this runs, so on such a field the decimal limit is the only way it fails:
 * give a `customMessage` that says so.
 *
 * @param args.fieldName - The Persian field name the message names.
 * @param args.devKey - The devKey the refusal carries.
 * @param args.customMessage - Replaces the default "must be a number" message; `$property` is the field name.
 * @param args.maxDecimalPlaces - The most decimal places allowed; no limit when omitted.
 * @param args.options - Any other class-validator options (`each`, `groups`, extra `context`).
 * @returns The property decorator.
 *
 * @example
 * class Input {
 *   @IsNumberFa({
 *     fieldName: 'نرخ کاهش',
 *     devKey: 'VLD_PLN_1108',
 *     maxDecimalPlaces: 4,
 *     customMessage: '$property باید عدد با حداکثر ۴ رقم اعشار باشد',
 *   })
 *   rate: number; // 12.5 passes, 12.34567 is refused with VLD_PLN_1108
 * }
 */
export function IsNumberFa(args: {
  fieldName: string;
  devKey: string;
  customMessage?: string;
  maxDecimalPlaces?: number;
  options?: ValidationOptions;
}) {
  const { fieldName, devKey, customMessage, maxDecimalPlaces, options } = args;
  return IsNumber(
    {
      allowNaN: false,
      allowInfinity: false,
      ...(maxDecimalPlaces !== undefined && { maxDecimalPlaces }),
    },
    {
      ...options,
      message: options?.message ?? faMessage(
        customMessage ? customMessage : FaMessageTranslate.IsNumber,
        fieldName,
      ),
      context: { devKey, ...options?.context },
    },
  );
}
