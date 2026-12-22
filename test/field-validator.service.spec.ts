import { validate } from 'class-validator';
import {
  FieldValidatorService,
  RuntimeValidatorBuilder,
  ValidationModule,
  ValidatorRegistry,
  ValidatorType,
} from '../src/validation';
import * as adapters from '../src/validation/adapters';

describe('FieldValidatorService', () => {
  const service = new FieldValidatorService();

  it('IS_NOT_EMPTY handles null, undefined, whitespace, empty arrays, and null-prototype objects', () => {
    expect(service.validate(null, ValidatorType.IS_NOT_EMPTY).valid).toBe(false);
    expect(service.validate(undefined, ValidatorType.IS_NOT_EMPTY).valid).toBe(false);
    expect(service.validate('', ValidatorType.IS_NOT_EMPTY).valid).toBe(false);
    expect(service.validate('   ', ValidatorType.IS_NOT_EMPTY).valid).toBe(false);
    expect(service.validate([], ValidatorType.IS_NOT_EMPTY).valid).toBe(false);
    expect(service.validate('ok', ValidatorType.IS_NOT_EMPTY).valid).toBe(true);
    expect(service.validate(0, ValidatorType.IS_NOT_EMPTY).valid).toBe(true);
    expect(service.validate(false, ValidatorType.IS_NOT_EMPTY).valid).toBe(true);
    expect(service.validate(Object.create(null), ValidatorType.IS_NOT_EMPTY).valid).toBe(true);
  });

  it('IS_STRING validates strings only', () => {
    expect(service.validate('abc', ValidatorType.IS_STRING).valid).toBe(true);
    expect(service.validate(123, ValidatorType.IS_STRING).valid).toBe(false);
    expect(service.validate(null, ValidatorType.IS_STRING).valid).toBe(false);
  });

  it('IS_NATIONAL_CODE rejects spaces, non-digits, repeated digits, and bad checksums', () => {
    expect(service.validate('0000000019', ValidatorType.IS_NATIONAL_CODE).valid).toBe(true);
    expect(service.validate('0000000027', ValidatorType.IS_NATIONAL_CODE).valid).toBe(true);
    // Regression: spaces must NOT be coerced to 0 by Number(' ')
    expect(service.validate(' 000000019', ValidatorType.IS_NATIONAL_CODE).valid).toBe(false);
    expect(service.validate('  00000019', ValidatorType.IS_NATIONAL_CODE).valid).toBe(false);
    expect(service.validate('0000000000', ValidatorType.IS_NATIONAL_CODE).valid).toBe(false);
    expect(service.validate('0000000036', ValidatorType.IS_NATIONAL_CODE).valid).toBe(false);
    expect(service.validate('123456789a', ValidatorType.IS_NATIONAL_CODE).valid).toBe(false);
    expect(service.validate(1234567890, ValidatorType.IS_NATIONAL_CODE).valid).toBe(false);
  });

  it('IS_BUSINESS_NATIONAL_CODE rejects spaces and validates 11-digit checksum', () => {
    expect(service.validate('00000000013', ValidatorType.IS_BUSINESS_NATIONAL_CODE).valid).toBe(true);
    expect(service.validate('00000000028', ValidatorType.IS_BUSINESS_NATIONAL_CODE).valid).toBe(true);
    expect(service.validate(' 0000000013', ValidatorType.IS_BUSINESS_NATIONAL_CODE).valid).toBe(false);
    expect(service.validate('00000000033', ValidatorType.IS_BUSINESS_NATIONAL_CODE).valid).toBe(false);
    expect(service.validate('123', ValidatorType.IS_BUSINESS_NATIONAL_CODE).valid).toBe(false);
  });

  it('IS_NATIONAL_ID accepts both valid 10-digit national codes and 11-digit business national codes', () => {
    expect(service.validate('0000000019', ValidatorType.IS_NATIONAL_ID).valid).toBe(true);
    // Regression: previously IS_NATIONAL_ID delegated only to validateNationalCode and rejected 11-digit IDs
    expect(service.validate('00000000013', ValidatorType.IS_NATIONAL_ID).valid).toBe(true);
    expect(service.validate('00000000028', ValidatorType.IS_NATIONAL_ID).valid).toBe(true);
    expect(service.validate(' 000000019', ValidatorType.IS_NATIONAL_ID).valid).toBe(false);
    expect(service.validate(' 0000000013', ValidatorType.IS_NATIONAL_ID).valid).toBe(false);
    expect(service.validate('0000000036', ValidatorType.IS_NATIONAL_ID).valid).toBe(false);
    expect(service.validate('00000000033', ValidatorType.IS_NATIONAL_ID).valid).toBe(false);
    expect(service.validate('12345', ValidatorType.IS_NATIONAL_ID).valid).toBe(false);
  });

  it('IS_IRAN_MOBILE validates 09XXXXXXXXX', () => {
    expect(service.validate('09123456789', ValidatorType.IS_IRAN_MOBILE).valid).toBe(true);
    expect(service.validate('9123456789', ValidatorType.IS_IRAN_MOBILE).valid).toBe(false);
    expect(service.validate('0912345678a', ValidatorType.IS_IRAN_MOBILE).valid).toBe(false);
  });

  it('IS_NUMBER rejects NaN, Infinity, -Infinity, and strings', () => {
    expect(service.validate(42, ValidatorType.IS_NUMBER).valid).toBe(true);
    expect(service.validate(0, ValidatorType.IS_NUMBER).valid).toBe(true);
    expect(service.validate(NaN, ValidatorType.IS_NUMBER).valid).toBe(false);
    expect(service.validate(Infinity, ValidatorType.IS_NUMBER).valid).toBe(false);
    expect(service.validate(-Infinity, ValidatorType.IS_NUMBER).valid).toBe(false);
    expect(service.validate('42', ValidatorType.IS_NUMBER).valid).toBe(false);
  });

  it('IS_BOOLEAN validates booleans only', () => {
    expect(service.validate(true, ValidatorType.IS_BOOLEAN).valid).toBe(true);
    expect(service.validate(false, ValidatorType.IS_BOOLEAN).valid).toBe(true);
    expect(service.validate('true', ValidatorType.IS_BOOLEAN).valid).toBe(false);
  });

  it('IS_DATE accepts valid Dates and YYYY-MM-DD, and rejects calendar rollover dates', () => {
    expect(service.validate(new Date('2024-02-29'), ValidatorType.IS_DATE).valid).toBe(true);
    expect(service.validate(new Date('invalid'), ValidatorType.IS_DATE).valid).toBe(false);
    expect(service.validate('2024-02-29', ValidatorType.IS_DATE).valid).toBe(true);
    // Regression: calendar rollover dates must be rejected
    expect(service.validate('2023-02-29', ValidatorType.IS_DATE).valid).toBe(false);
    expect(service.validate('2024-02-31', ValidatorType.IS_DATE).valid).toBe(false);
    expect(service.validate('2024-04-31', ValidatorType.IS_DATE).valid).toBe(false);
    expect(service.validate('2024-13-01', ValidatorType.IS_DATE).valid).toBe(false);
  });

  it('IS_ENUM validates against enumValues', () => {
    expect(service.validate('A', ValidatorType.IS_ENUM, { enumValues: ['A', 'B'] }).valid).toBe(true);
    expect(service.validate('C', ValidatorType.IS_ENUM, { enumValues: ['A', 'B'] }).valid).toBe(false);
    expect(service.validate('anything', ValidatorType.IS_ENUM).valid).toBe(true);
  });

  it('MAX_LENGTH and MIN_LENGTH handle bounds and missing bounds safely', () => {
    expect(service.validate('abc', ValidatorType.MAX_LENGTH, { max: 3 }).valid).toBe(true);
    expect(service.validate('abcd', ValidatorType.MAX_LENGTH, { max: 3 }).valid).toBe(false);
    expect(service.validate('abc', ValidatorType.MAX_LENGTH).valid).toBe(false);
    expect(service.validate('abc', ValidatorType.MIN_LENGTH, { min: 3 }).valid).toBe(true);
    expect(service.validate('ab', ValidatorType.MIN_LENGTH, { min: 3 }).valid).toBe(false);
    expect(service.validate('abc', ValidatorType.MIN_LENGTH).valid).toBe(false);
  });

  it('MATCHES supports string and RegExp patterns, and safely rejects missing or invalid regexes', () => {
    expect(service.validate('abc123', ValidatorType.MATCHES, { pattern: '^[a-z]+\\d+$' }).valid).toBe(true);
    expect(service.validate('abc123', ValidatorType.MATCHES, { pattern: /^[a-z]+\d+$/ }).valid).toBe(true);
    expect(service.validate('abc', ValidatorType.MATCHES, { pattern: '^\\d+$' }).valid).toBe(false);
    expect(service.validate('abc', ValidatorType.MATCHES, { pattern: '[' }).valid).toBe(false);
    expect(service.validate('abc', ValidatorType.MATCHES).valid).toBe(false);
  });

  it('IS_EMAIL and IS_UUID validate formats and unknown types pass through', () => {
    expect(service.validate('user@example.com', ValidatorType.IS_EMAIL).valid).toBe(true);
    expect(service.validate('not-an-email', ValidatorType.IS_EMAIL).valid).toBe(false);
    expect(service.validate('550e8400-e29b-41d4-a716-446655440000', ValidatorType.IS_UUID).valid).toBe(true);
    expect(service.validate('not-a-uuid', ValidatorType.IS_UUID).valid).toBe(false);
    expect(service.validate('anything', ValidatorType.IS_SLUG).valid).toBe(true);
  });
});

describe('ValidatorRegistry, RuntimeValidatorBuilder, and ValidationModule', () => {
  it('throws when resolving an unregistered validator type', () => {
    const registry = new ValidatorRegistry();
    expect(() => registry.resolve(ValidatorType.IS_STRING)).toThrow(
      'No validator adapter registered for type: IS_STRING',
    );
  });

  it('applies multiple runtime validators and merges per-validator context', async () => {
    const registry = new ValidatorRegistry();
    registry.register(new adapters.IsStringAdapter());
    registry.register(new adapters.MinLengthAdapter());
    const builder = new RuntimeValidatorBuilder(registry);

    class DynamicDto {
      name: unknown;
    }

    builder.apply(
      DynamicDto.prototype,
      'name',
      [
        { type: ValidatorType.IS_STRING, options: {} },
        {
          type: ValidatorType.MIN_LENGTH,
          options: { min: 4 },
          context: { devKey: 'VLD_NAME_MIN', customMessage: 'حداقل ۴ کاراکتر' },
        },
      ],
      { fieldName: 'نام', devKey: 'VLD_NAME_STR' },
    );

    const dto = new DynamicDto();
    dto.name = 'ab';
    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
    expect(errors[0].contexts?.minLength).toMatchObject({ devKey: 'VLD_NAME_MIN' });
    expect(errors[0].constraints?.minLength).toBe('حداقل ۴ کاراکتر');
  });

  it('ValidationModule registers an adapter for every ValidatorType', () => {
    const registry = new ValidatorRegistry();
    new ValidationModule(
      registry,
      new adapters.ArrayMaxSizeAdapter(),
      new adapters.ArrayMinSizeAdapter(),
      new adapters.ArrayNotEmptyAdapter(),
      new adapters.IsArrayAdapter(),
      new adapters.IsBooleanAdapter(),
      new adapters.IsBusinessNationalCodeAdapter(),
      new adapters.IsDateAdapter(),
      new adapters.IsDateCustomAdapter(),
      new adapters.IsDateStringAdapter(),
      new adapters.IsDefinedAdapter(),
      new adapters.IsEmailAdapter(),
      new adapters.IsEmptyAdapter(),
      new adapters.IsEnumAdapter(),
      new adapters.IsInAdapter(),
      new adapters.IsIntAdapter(),
      new adapters.IsIranMobileAdapter(),
      new adapters.IsNationalCodeAdapter(),
      new adapters.IsNationalIdAdapter(),
      new adapters.IsNegativeAdapter(),
      new adapters.IsNotEmptyAdapter(),
      new adapters.IsNotInAdapter(),
      new adapters.IsNumberAdapter(),
      new adapters.IsNumberStringAdapter(),
      new adapters.IsObjectAdapter(),
      new adapters.IsPhoneNumberAdapter(),
      new adapters.IsPositiveAdapter(),
      new adapters.IsSlugAdapter(),
      new adapters.IsStringAdapter(),
      new adapters.IsUrlAdapter(),
      new adapters.IsUUIDAdapter(),
      new adapters.LengthAdapter(),
      new adapters.MatchesAdapter(),
      new adapters.MaxAdapter(),
      new adapters.MaxLengthAdapter(),
      new adapters.MinAdapter(),
      new adapters.MinLengthAdapter(),
    );

    for (const type of Object.values(ValidatorType)) {
      expect(registry.resolve(type).type).toBe(type);
    }
  });
});
