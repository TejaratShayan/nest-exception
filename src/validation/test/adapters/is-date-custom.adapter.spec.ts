import { IsDateCustomAdapter } from '../../adapters/is-date-custom.adapter';
import { ValidationContext } from '../../contracts/validator-context.interface';
import { ValidatorType } from '../../registry/validator.types';
import { validate, ValidationError } from 'class-validator';

const context: ValidationContext = {
  fieldName: 'فیلد تست',
  devKey: 'VLD_TEST_0001',
};

const adapter = new IsDateCustomAdapter();
type Options = Parameters<IsDateCustomAdapter['create']>[0];

async function check(
  options: Options,
  value: unknown,
  ctx: ValidationContext = context,
): Promise<ValidationError[]> {
  class Target {
    value: unknown;
  }
  adapter.create(options, ctx)(Target.prototype, 'value');
  const target = new Target();
  target.value = value;
  return validate(target);
}

describe('IsDateCustomAdapter', () => {
  const options: Options = { isRequired: true };

  it('is registered as ValidatorType.IS_DATE_CUSTOM', () => {
    expect(adapter.type).toBe(ValidatorType.IS_DATE_CUSTOM);
  });

  it.each<[unknown]>([['2024-01-31'], [new Date('2024-01-01')]])(
    'accepts %p',
    async (value) => {
      expect(await check(options, value)).toEqual([]);
    },
  );

  it.each<[unknown]>([['2024/01/31'], ['2024-01-31T10:00:00Z'], [''], [null]])(
    'rejects %p with devKey and message',
    async (value) => {
      const errors = await check(options, value);
      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('value');
      const contexts = Object.values(errors[0].contexts ?? {});
      expect(contexts).toHaveLength(1);
      expect(contexts[0]).toMatchObject({ devKey: context.devKey });
      const messages = Object.values(errors[0].constraints ?? {});
      expect(messages).toHaveLength(1);
      expect(messages[0]).toContain(context.fieldName);
    },
  );

  it('uses customMessage instead of the default message', async () => {
    const errors = await check(options, '2024/01/31', {
      ...context,
      customMessage: 'پیام سفارشی',
    });
    expect(Object.values(errors[0].constraints ?? {})).toEqual(['پیام سفارشی']);
  });

  it('isRequired=false accepts empty values', async () => {
    for (const value of [null, undefined, '']) {
      expect(await check({ isRequired: false }, value)).toEqual([]);
    }
  });

  it('isRequired=false still rejects a malformed date', async () => {
    const errors = await check({ isRequired: false }, '31-01-2024');
    expect(errors).toHaveLength(1);
  });
});
