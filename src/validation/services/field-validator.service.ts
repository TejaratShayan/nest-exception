import { Injectable } from '@nestjs/common';

import { ValidatorType } from '../registry/validator.types';

export interface FieldValidationResult {
  valid: boolean;
  defaultMessage: string;
}

@Injectable()
export class FieldValidatorService {
  validate(
    value: unknown,
    validatorType: ValidatorType,
    options?: Record<string, unknown>,
  ): FieldValidationResult {
    switch (validatorType) {
      case ValidatorType.IS_NOT_EMPTY:
        return this.validateNotEmpty(value);
      case ValidatorType.IS_STRING:
        return this.validateString(value);
      case ValidatorType.IS_NATIONAL_CODE:
        return this.validateNationalCode(value);
      case ValidatorType.IS_IRAN_MOBILE:
        return this.validateIranMobile(value);
      case ValidatorType.IS_BUSINESS_NATIONAL_CODE:
        return this.validateBusinessNationalCode(value);
      case ValidatorType.IS_NATIONAL_ID:
        return this.validateNationalId(value);
      case ValidatorType.IS_ENUM:
        return this.validateEnum(value, options?.enumValues as string[]);
      case ValidatorType.IS_NUMBER:
        return this.validateNumber(value);
      case ValidatorType.IS_BOOLEAN:
        return this.validateBoolean(value);
      case ValidatorType.IS_DATE:
        return this.validateDate(value);
      case ValidatorType.MAX_LENGTH:
        return this.validateMaxLength(value, options?.max as number);
      case ValidatorType.MIN_LENGTH:
        return this.validateMinLength(value, options?.min as number);
      case ValidatorType.MATCHES:
        return this.validateMatches(
          value,
          options?.pattern as string | RegExp | undefined,
        );
      case ValidatorType.IS_EMAIL:
        return this.validateEmail(value);
      case ValidatorType.IS_UUID:
        return this.validateUuid(value);
      default:
        return { valid: true, defaultMessage: '' };
    }
  }

  private validateNotEmpty(value: unknown): FieldValidationResult {
    if (
      value === null ||
      value === undefined ||
      (typeof value === 'string' && value.trim().length === 0) ||
      (Array.isArray(value) && value.length === 0)
    ) {
      return { valid: false, defaultMessage: 'این فیلد الزامی است' };
    }
    return { valid: true, defaultMessage: '' };
  }

  private validateString(value: unknown): FieldValidationResult {
    if (typeof value !== 'string') {
      return { valid: false, defaultMessage: 'مقدار باید رشته باشد' };
    }
    return { valid: true, defaultMessage: '' };
  }

  private validateNationalCode(value: unknown): FieldValidationResult {
    if (!value || typeof value !== 'string' || !/^\d{10}$/.test(value)) {
      return { valid: false, defaultMessage: 'کد ملی باید ۱۰ رقمی باشد' };
    }

    if (/^(\d)\1{9}$/.test(value)) {
      return { valid: false, defaultMessage: 'کد ملی نامعتبر است' };
    }

    const chars = value.split('').map(Number);
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += chars[i] * (10 - i);
    }

    const remainder = sum % 11;
    const checkDigit = remainder < 2 ? remainder : 11 - remainder;

    if (chars[9] !== checkDigit) {
      return { valid: false, defaultMessage: 'کد ملی نامعتبر است' };
    }

    return { valid: true, defaultMessage: '' };
  }

  private validateIranMobile(value: unknown): FieldValidationResult {
    if (!value || typeof value !== 'string' || !/^09\d{9}$/.test(value)) {
      return {
        valid: false,
        defaultMessage: 'شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد',
      };
    }
    return { valid: true, defaultMessage: '' };
  }

  private validateBusinessNationalCode(value: unknown): FieldValidationResult {
    if (!value || typeof value !== 'string' || !/^\d{11}$/.test(value)) {
      return {
        valid: false,
        defaultMessage: 'شناسه ملی کسب‌وکار باید ۱۱ رقمی باشد',
      };
    }

    const chars = value.split('');
    const controlNum = +(chars.pop() || '0');
    const numbers = chars.map((d) => +d);
    const x = numbers[chars.length - 1] + 2;
    const coefficients = [29, 27, 23, 19, 17, 29, 27, 23, 19, 17];
    let result =
      numbers.reduce((a, b, i) => (b + x) * coefficients[i] + a, 0) % 11;

    if (result === 10) {
      result = 0;
    }

    if (result !== controlNum) {
      return { valid: false, defaultMessage: 'شناسه ملی کسب‌وکار نامعتبر است' };
    }

    return { valid: true, defaultMessage: '' };
  }

  private validateNationalId(value: unknown): FieldValidationResult {
    if (typeof value === 'string' && value.length === 11) {
      return this.validateBusinessNationalCode(value);
    }
    if (typeof value === 'string' && value.length === 10) {
      return this.validateNationalCode(value);
    }
    return {
      valid: false,
      defaultMessage: 'شناسه ملی باید ۱۰ یا ۱۱ رقمی باشد',
    };
  }

  private validateEnum(
    value: unknown,
    enumValues?: string[],
  ): FieldValidationResult {
    if (!enumValues || !Array.isArray(enumValues)) {
      return { valid: true, defaultMessage: '' };
    }
    if (!enumValues.includes(value as string)) {
      return { valid: false, defaultMessage: 'مقدار انتخابی معتبر نیست' };
    }
    return { valid: true, defaultMessage: '' };
  }

  private validateNumber(value: unknown): FieldValidationResult {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return { valid: false, defaultMessage: 'مقدار باید عدد باشد' };
    }
    return { valid: true, defaultMessage: '' };
  }

  private validateBoolean(value: unknown): FieldValidationResult {
    if (typeof value !== 'boolean') {
      return { valid: false, defaultMessage: 'مقدار باید true یا false باشد' };
    }
    return { valid: true, defaultMessage: '' };
  }

  private validateDate(value: unknown): FieldValidationResult {
    if (value instanceof Date && !isNaN(value.getTime())) {
      return { valid: true, defaultMessage: '' };
    }
    if (typeof value === 'string') {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      if (match) {
        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);
        const d = new Date(Date.UTC(year, month - 1, day));
        if (
          !isNaN(d.getTime()) &&
          d.getUTCFullYear() === year &&
          d.getUTCMonth() + 1 === month &&
          d.getUTCDate() === day
        ) {
          return { valid: true, defaultMessage: '' };
        }
      }
    }
    return { valid: false, defaultMessage: 'مقدار باید تاریخ معتبر باشد' };
  }

  private validateMaxLength(
    value: unknown,
    max: number,
  ): FieldValidationResult {
    if (typeof value !== 'string' || typeof max !== 'number' || value.length > max) {
      return {
        valid: false,
        defaultMessage: `حداکثر طول مجاز ${max} کاراکتر است`,
      };
    }
    return { valid: true, defaultMessage: '' };
  }

  private validateMinLength(
    value: unknown,
    min: number,
  ): FieldValidationResult {
    if (typeof value !== 'string' || typeof min !== 'number' || value.length < min) {
      return {
        valid: false,
        defaultMessage: `حداقل طول مجاز ${min} کاراکتر است`,
      };
    }
    return { valid: true, defaultMessage: '' };
  }

  private validateMatches(
    value: unknown,
    pattern: string | RegExp | undefined,
  ): FieldValidationResult {
    if (typeof value !== 'string' || pattern === undefined || pattern === null) {
      return { valid: false, defaultMessage: 'فرمت وارد شده معتبر نیست' };
    }
    let regex: RegExp;
    try {
      regex = pattern instanceof RegExp ? pattern : new RegExp(pattern);
    } catch {
      return { valid: false, defaultMessage: 'فرمت وارد شده معتبر نیست' };
    }
    if (!regex.test(value)) {
      return { valid: false, defaultMessage: 'فرمت وارد شده معتبر نیست' };
    }
    return { valid: true, defaultMessage: '' };
  }

  private validateEmail(value: unknown): FieldValidationResult {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (typeof value !== 'string' || !emailRegex.test(value)) {
      return { valid: false, defaultMessage: 'ایمیل معتبر نیست' };
    }
    return { valid: true, defaultMessage: '' };
  }

  private validateUuid(value: unknown): FieldValidationResult {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (typeof value !== 'string' || !uuidRegex.test(value)) {
      return { valid: false, defaultMessage: 'شناسه معتبر نیست' };
    }
    return { valid: true, defaultMessage: '' };
  }
}
