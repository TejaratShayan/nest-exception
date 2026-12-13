import { Module } from '@nestjs/common';

import { ArrayMaxSizeAdapter } from './adapters/array-max-size.adapter';
import { ArrayMinSizeAdapter } from './adapters/array-min-size.adapter';
import { ArrayNotEmptyAdapter } from './adapters/array-not-empty.adapter';
import { IsArrayAdapter } from './adapters/is-array.adapter';
import { IsBooleanAdapter } from './adapters/is-boolean.adapter';
import { IsBusinessNationalCodeAdapter } from './adapters/is-business-national-code.adapter';
import { IsDateAdapter } from './adapters/is-date.adapter';
import { IsDateCustomAdapter } from './adapters/is-date-custom.adapter';
import { IsDateStringAdapter } from './adapters/is-date-string.adapter';
import { IsDefinedAdapter } from './adapters/is-defined.adapter';
import { IsEmailAdapter } from './adapters/is-email.adapter';
import { IsEmptyAdapter } from './adapters/is-empty.adapter';
import { IsEnumAdapter } from './adapters/is-enum.adapter';
import { IsInAdapter } from './adapters/is-in.adapter';
import { IsIntAdapter } from './adapters/is-int.adapter';
import { IsIranMobileAdapter } from './adapters/is-iran-mobile.adapter';
import { IsNationalCodeAdapter } from './adapters/is-national-code.adapter';
import { IsNationalIdAdapter } from './adapters/is-national-id.adapter';
import { IsNegativeAdapter } from './adapters/is-negative.adapter';
import { IsNotEmptyAdapter } from './adapters/is-not-empty.adapter';
import { IsNotInAdapter } from './adapters/is-not-in.adapter';
import { IsNumberAdapter } from './adapters/is-number.adapter';
import { IsNumberStringAdapter } from './adapters/is-number-string.adapter';
import { IsObjectAdapter } from './adapters/is-object.adapter';
import { IsPhoneNumberAdapter } from './adapters/is-phone-number.adapter';
import { IsPositiveAdapter } from './adapters/is-positive.adapter';
import { IsSlugAdapter } from './adapters/is-slug.adapter';
import { IsStringAdapter } from './adapters/is-string.adapter';
import { IsUrlAdapter } from './adapters/is-url.adapter';
import { IsUUIDAdapter } from './adapters/is-uuid.adapter';
import { LengthAdapter } from './adapters/length.adapter';
import { MatchesAdapter } from './adapters/matches.adapter';
import { MaxAdapter } from './adapters/max.adapter';
import { MaxLengthAdapter } from './adapters/max-length.adapter';
import { MinAdapter } from './adapters/min.adapter';
import { MinLengthAdapter } from './adapters/min-length.adapter';
import { RuntimeValidatorBuilder } from './builder/runtime-validator.builder';
import { ValidatorRegistry } from './registry/validator.registry';
import { FieldValidatorService } from './services/field-validator.service';

@Module({
  providers: [
    ValidatorRegistry,
    RuntimeValidatorBuilder,
    ArrayMaxSizeAdapter,
    ArrayMinSizeAdapter,
    ArrayNotEmptyAdapter,
    IsArrayAdapter,
    IsBooleanAdapter,
    IsBusinessNationalCodeAdapter,
    IsDateAdapter,
    IsDateCustomAdapter,
    IsDateStringAdapter,
    IsDefinedAdapter,
    IsEmailAdapter,
    IsEmptyAdapter,
    IsEnumAdapter,
    IsInAdapter,
    IsIntAdapter,
    IsIranMobileAdapter,
    IsNationalCodeAdapter,
    IsNationalIdAdapter,
    IsNegativeAdapter,
    IsNotEmptyAdapter,
    IsNotInAdapter,
    IsNumberAdapter,
    IsNumberStringAdapter,
    IsObjectAdapter,
    IsPhoneNumberAdapter,
    IsPositiveAdapter,
    IsSlugAdapter,
    IsStringAdapter,
    IsUrlAdapter,
    IsUUIDAdapter,
    LengthAdapter,
    MatchesAdapter,
    MaxAdapter,
    MaxLengthAdapter,
    MinAdapter,
    MinLengthAdapter,
    FieldValidatorService,
  ],
  exports: [ValidatorRegistry, RuntimeValidatorBuilder, FieldValidatorService],
})
export class ValidationModule {
  constructor(
    registry: ValidatorRegistry,
    arrayMaxSize: ArrayMaxSizeAdapter,
    arrayMinSize: ArrayMinSizeAdapter,
    arrayNotEmpty: ArrayNotEmptyAdapter,
    isArray: IsArrayAdapter,
    isBoolean: IsBooleanAdapter,
    isBusinessNationalCode: IsBusinessNationalCodeAdapter,
    isDate: IsDateAdapter,
    isDateCustom: IsDateCustomAdapter,
    isDateString: IsDateStringAdapter,
    isDefined: IsDefinedAdapter,
    isEmail: IsEmailAdapter,
    isEmpty: IsEmptyAdapter,
    isEnum: IsEnumAdapter,
    isIn: IsInAdapter,
    isInt: IsIntAdapter,
    isIranMobile: IsIranMobileAdapter,
    isNationalCode: IsNationalCodeAdapter,
    isNationalId: IsNationalIdAdapter,
    isNegative: IsNegativeAdapter,
    isNotEmpty: IsNotEmptyAdapter,
    isNotIn: IsNotInAdapter,
    isNumber: IsNumberAdapter,
    isNumberString: IsNumberStringAdapter,
    isObject: IsObjectAdapter,
    isPhoneNumber: IsPhoneNumberAdapter,
    isPositive: IsPositiveAdapter,
    isSlug: IsSlugAdapter,
    isString: IsStringAdapter,
    isUrl: IsUrlAdapter,
    isUUID: IsUUIDAdapter,
    length: LengthAdapter,
    matches: MatchesAdapter,
    max: MaxAdapter,
    maxLength: MaxLengthAdapter,
    min: MinAdapter,
    minLength: MinLengthAdapter,
  ) {
    registry.register(arrayMaxSize);
    registry.register(arrayMinSize);
    registry.register(arrayNotEmpty);
    registry.register(isArray);
    registry.register(isBoolean);
    registry.register(isBusinessNationalCode);
    registry.register(isDate);
    registry.register(isDateCustom);
    registry.register(isDateString);
    registry.register(isDefined);
    registry.register(isEmail);
    registry.register(isEmpty);
    registry.register(isEnum);
    registry.register(isIn);
    registry.register(isInt);
    registry.register(isIranMobile);
    registry.register(isNationalCode);
    registry.register(isNationalId);
    registry.register(isNegative);
    registry.register(isNotEmpty);
    registry.register(isNotIn);
    registry.register(isNumber);
    registry.register(isNumberString);
    registry.register(isObject);
    registry.register(isPhoneNumber);
    registry.register(isPositive);
    registry.register(isSlug);
    registry.register(isString);
    registry.register(isUrl);
    registry.register(isUUID);
    registry.register(length);
    registry.register(matches);
    registry.register(max);
    registry.register(maxLength);
    registry.register(min);
    registry.register(minLength);
  }
}
