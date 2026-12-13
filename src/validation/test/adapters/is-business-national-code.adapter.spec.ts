import { IsBusinessNationalCodeAdapter } from '../../adapters/is-business-national-code.adapter';
import { ValidationContext } from '../../contracts/validator-context.interface';
import { ValidatorType } from '../../registry/validator.types';
import { validate, ValidationError } from 'class-validator';

const context: ValidationContext = {
  fieldName: 'فیلد تست',
  devKey: 'VLD_TEST_0001',
};

const adapter = new IsBusinessNationalCodeAdapter();
type Options = Parameters<IsBusinessNationalCodeAdapter['create']>[0];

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

describe('IsBusinessNationalCodeAdapter', () => {
  const options: Options = {};

  it('is registered as ValidatorType.IS_BUSINESS_NATIONAL_CODE', () => {
    expect(adapter.type).toBe(ValidatorType.IS_BUSINESS_NATIONAL_CODE);
  });

  it.each<[unknown]>([['10100001235'], ['14000123453']])(
    'accepts %p',
    async (value) => {
      expect(await check(options, value)).toEqual([]);
    },
  );

  it.each<[unknown]>([['10100001234'], ['1234567891'], ['']])(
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
    const errors = await check(options, '10100001234', {
      ...context,
      customMessage: 'پیام سفارشی',
    });
    expect(Object.values(errors[0].constraints ?? {})).toEqual(['پیام سفارشی']);
  });
});
