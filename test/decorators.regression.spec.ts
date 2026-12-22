import { validate } from 'class-validator';
import {
  faMessage,
  IsBusinessNationalCodeFa,
  IsDateCustomFa,
  IsEnumFa,
  IsIranMobileFa,
  IsNationalCodeFa,
  IsNationalIdFa,
  IsNumberFa,
  IsStringFa,
  IsUUIDFa,
  LengthFa,
  MatchesFa,
} from '../src/decorators/class-validator';
import { IsSlugAdapter } from '../src/validation/adapters/is-slug.adapter';

describe('class-validator decorator regressions', () => {
  it('preserves devKey in context when extra options.context is passed', async () => {
    enum Role {
      ADMIN = 'ADMIN',
    }
    class Dto {
      @IsStringFa({
        fieldName: 'نام',
        devKey: 'VLD_STR_1',
        options: { context: { source: 'body' } },
      })
      str: unknown = 123;

      @IsNumberFa({
        fieldName: 'مبلغ',
        devKey: 'VLD_NUM_1',
        maxDecimalPlaces: 2,
        options: { context: { source: 'body' } },
      })
      num: unknown = 1.234;

      @IsEnumFa({
        fieldName: 'نقش',
        devKey: 'VLD_ENUM_1',
        enumObj: Role,
        options: { context: { source: 'body' } },
      })
      role: unknown = 'USER';

      @MatchesFa({
        fieldName: 'کد',
        devKey: 'VLD_MATCH_1',
        pattern: /^A\d+$/,
        options: { context: { source: 'body' } },
      })
      code: unknown = 'B1';

      @LengthFa({
        fieldName: 'عنوان',
        devKey: 'VLD_LEN_1',
        min: 3,
        max: 5,
        options: { context: { source: 'body' } },
      })
      title: unknown = 'a';

      @IsNationalCodeFa({
        fieldName: 'کد ملی',
        devKey: 'VLD_NC_1',
        options: { context: { source: 'body' } },
      })
      nc: unknown = '0000000036';

      @IsBusinessNationalCodeFa({
        fieldName: 'شناسه ملی',
        devKey: 'VLD_BNC_1',
        options: { context: { source: 'body' } },
      })
      bnc: unknown = '00000000033';

      @IsNationalIdFa({
        fieldName: 'شناسه',
        devKey: 'VLD_NID_1',
        options: { context: { source: 'body' } },
      })
      nid: unknown = '0000000036';

      @IsDateCustomFa({
        fieldName: 'تاریخ',
        devKey: 'VLD_DATE_1',
        isRequired: true,
        options: { context: { source: 'body' } },
      })
      date: unknown = '2024-02-31';

      @IsIranMobileFa({
        fieldName: 'موبایل',
        devKey: 'VLD_MOB_1',
        options: { context: { source: 'body' } },
      })
      mobile: unknown = '123';

      @IsUUIDFa({
        fieldName: 'شناسه یکتا',
        devKey: 'VLD_UUID_1',
        options: { context: { source: 'body' } },
      })
      uuid: unknown = 'not-uuid';
    }

    const errors = await validate(new Dto());
    expect(errors).toHaveLength(11);
    for (const err of errors) {
      const ctx = Object.values(err.contexts ?? {})[0] as Record<string, unknown>;
      expect(ctx.source).toBe('body');
      expect(typeof ctx.devKey).toBe('string');
      expect((ctx.devKey as string).startsWith('VLD_')).toBe(true);
    }
  });

  it('IsSlugAdapter preserves devKey when validationOptions.context is passed', async () => {
    const adapter = new IsSlugAdapter();
    class Target {
      slug: unknown = 'bad slug!';
    }
    adapter.create(
      {},
      {
        fieldName: 'اسلاگ',
        devKey: 'VLD_SLUG_1',
        validationOptions: { context: { extra: true } },
      },
    )(Target.prototype, 'slug');

    const errors = await validate(new Target());
    expect(errors).toHaveLength(1);
    expect(errors[0].contexts?.IsSlug).toEqual({ devKey: 'VLD_SLUG_1', extra: true });
  });

  it('faMessage does not interpret $-replacement tokens and replaces all $property occurrences', () => {
    expect(faMessage('$property و دوباره $property', 'قیمت ($& $$)')).toBe(
      'قیمت ($& $$) و دوباره قیمت ($& $$)',
    );
    expect(faMessage('{constraint1} تا {constraint2}', 'x', '$&', '$$')).toBe('$& تا $$');
  });

  it('LengthFa with max omitted uses MinLength message instead of printing undefined', async () => {
    class Dto {
      @LengthFa({ fieldName: 'نام', devKey: 'VLD_LEN_2', min: 5 })
      name = 'abc';
    }
    const errors = await validate(new Dto());
    expect(errors).toHaveLength(1);
    const msg = Object.values(errors[0].constraints ?? {})[0];
    expect(msg).not.toContain('undefined');
    expect(msg).toContain('5');
  });

  it('national code / business code / national id reject spaces and handle Symbol/Object/number without throwing', async () => {
    class Dto {
      @IsNationalCodeFa({ fieldName: 'کد ملی', devKey: 'VLD_NC_2' })
      nc: unknown;

      @IsBusinessNationalCodeFa({ fieldName: 'شناسه ملی', devKey: 'VLD_BNC_2' })
      bnc: unknown;

      @IsNationalIdFa({ fieldName: 'شناسه', devKey: 'VLD_NID_2' })
      nid: unknown;
    }

    // Space-padded codes must fail
    const spaced = new Dto();
    spaced.nc = ' 000000019';
    spaced.bnc = ' 0000000013';
    spaced.nid = ' 000000019';
    const spacedErrors = await validate(spaced);
    expect(spacedErrors).toHaveLength(3);

    // Symbols, objects, and numbers must not throw in defaultMessage
    for (const adversarial of [Symbol('x'), {}, 1234567890, 'abcdefghij']) {
      const dto = new Dto();
      dto.nc = adversarial;
      dto.bnc = adversarial;
      dto.nid = adversarial;
      const errors = await validate(dto);
      expect(errors).toHaveLength(3);
      for (const err of errors) {
        expect(Object.values(err.constraints ?? {})[0]).toBeTruthy();
      }
    }
  });

  it('IsDateCustomFa rejects calendar rollover dates, accepts leap day, and uses YYYY-MM-DD in message', async () => {
    class Dto {
      @IsDateCustomFa({ fieldName: 'تاریخ', devKey: 'VLD_DATE_2', isRequired: true })
      date: unknown;
    }

    const leap = new Dto();
    leap.date = '2024-02-29';
    expect(await validate(leap)).toEqual([]);

    for (const invalid of ['2023-02-29', '2024-02-31', '2024-04-31', '2024-00-10']) {
      const dto = new Dto();
      dto.date = invalid;
      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      const msg = Object.values(errors[0].constraints ?? {})[0];
      expect(msg).toContain('YYYY-MM-DD');
      expect(msg).not.toContain('YYYYY-MM-DD');
    }
  });

  it('IsDateCustomFa checks __raw_<prop> override when present', async () => {
    class Dto {
      @IsDateCustomFa({ fieldName: 'تاریخ', devKey: 'VLD_DATE_3', isRequired: true })
      date: unknown;
      __raw_date: unknown;
    }

    const dto = new Dto();
    dto.date = new Date('2024-01-01');
    dto.__raw_date = 'not-a-date';
    const errors = await validate(dto);
    expect(errors).toHaveLength(1);
  });
});
