import { ValidatorType } from '../registry/validator.types';

export type EmptyOptions = Record<string, never>;

export type IsNotEmptyOptions = EmptyOptions;
export type IsStringOptions = EmptyOptions;
export type IsArrayOptions = EmptyOptions;
export type IsDefinedOptions = EmptyOptions;
export type IsObjectOptions = EmptyOptions;
export type IsBooleanOptions = EmptyOptions;
export type IsEmptyOptions = EmptyOptions;
export type IsDateOptions = EmptyOptions;
export type IsIntOptions = EmptyOptions;
export type IsPositiveOptions = EmptyOptions;
export type IsNegativeOptions = EmptyOptions;
export type IsNumberOptions = EmptyOptions;
export type IsEmailOptions = EmptyOptions;
export type IsUrlOptions = EmptyOptions;
export type IsUUIDOptions = EmptyOptions;
export type IsPhoneNumberOptions = EmptyOptions;
export type IsDateStringOptions = EmptyOptions;
export type IsNumberStringOptions = EmptyOptions;
export type ArrayNotEmptyOptions = EmptyOptions;
export type IsSlugOptions = EmptyOptions;

export interface MaxLengthOptions {
  max: number;
}

export interface MinLengthOptions {
  min: number;
}

export interface ArrayMaxSizeOptions {
  max: number;
}

export interface ArrayMinSizeOptions {
  min: number;
}

export interface MinOptions {
  minValue: number;
}

export interface MaxOptions {
  maxValue: number;
}

export interface LengthOptions {
  min: number;
  max?: number;
}

export interface MatchesOptions {
  pattern: RegExp;
}

export interface IsEnumOptions {
  enumObj: object;
}

export interface IsInOptions {
  values: unknown[];
}

export interface IsNotInOptions {
  values: unknown[];
}

export interface IsDateCustomOptions {
  isRequired: boolean;
}

export type IsNationalCodeOptions = EmptyOptions;
export type IsBusinessNationalCodeOptions = EmptyOptions;
export type IsNationalIdOptions = EmptyOptions;
export type IsIranMobileOptions = EmptyOptions;

export type ValidatorOptionsMap = {
  [ValidatorType.IS_NOT_EMPTY]: IsNotEmptyOptions;
  [ValidatorType.IS_STRING]: IsStringOptions;
  [ValidatorType.IS_ARRAY]: IsArrayOptions;
  [ValidatorType.IS_DEFINED]: IsDefinedOptions;
  [ValidatorType.IS_OBJECT]: IsObjectOptions;
  [ValidatorType.IS_BOOLEAN]: IsBooleanOptions;
  [ValidatorType.IS_EMPTY]: IsEmptyOptions;
  [ValidatorType.IS_DATE]: IsDateOptions;
  [ValidatorType.IS_INT]: IsIntOptions;
  [ValidatorType.IS_POSITIVE]: IsPositiveOptions;
  [ValidatorType.IS_NEGATIVE]: IsNegativeOptions;
  [ValidatorType.IS_NUMBER]: IsNumberOptions;
  [ValidatorType.IS_EMAIL]: IsEmailOptions;
  [ValidatorType.IS_URL]: IsUrlOptions;
  [ValidatorType.IS_UUID]: IsUUIDOptions;
  [ValidatorType.IS_PHONE_NUMBER]: IsPhoneNumberOptions;
  [ValidatorType.IS_DATE_STRING]: IsDateStringOptions;
  [ValidatorType.IS_NUMBER_STRING]: IsNumberStringOptions;
  [ValidatorType.MAX_LENGTH]: MaxLengthOptions;
  [ValidatorType.MIN_LENGTH]: MinLengthOptions;
  [ValidatorType.ARRAY_MAX_SIZE]: ArrayMaxSizeOptions;
  [ValidatorType.ARRAY_MIN_SIZE]: ArrayMinSizeOptions;
  [ValidatorType.ARRAY_NOT_EMPTY]: ArrayNotEmptyOptions;
  [ValidatorType.MIN]: MinOptions;
  [ValidatorType.MAX]: MaxOptions;
  [ValidatorType.LENGTH]: LengthOptions;
  [ValidatorType.MATCHES]: MatchesOptions;
  [ValidatorType.IS_ENUM]: IsEnumOptions;
  [ValidatorType.IS_IN]: IsInOptions;
  [ValidatorType.IS_NOT_IN]: IsNotInOptions;
  [ValidatorType.IS_DATE_CUSTOM]: IsDateCustomOptions;
  [ValidatorType.IS_NATIONAL_CODE]: IsNationalCodeOptions;
  [ValidatorType.IS_BUSINESS_NATIONAL_CODE]: IsBusinessNationalCodeOptions;
  [ValidatorType.IS_NATIONAL_ID]: IsNationalIdOptions;
  [ValidatorType.IS_IRAN_MOBILE]: IsIranMobileOptions;
  [ValidatorType.IS_SLUG]: IsSlugOptions;
};
