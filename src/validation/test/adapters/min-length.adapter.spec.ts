import { MinLengthAdapter } from '../../adapters/min-length.adapter';
import { ValidationContext } from '../../contracts/validator-context.interface';
import { ValidatorType } from '../../registry/validator.types';
import { validate, ValidationError } from 'class-validator';

const context: ValidationContext = {
  fieldName: 'فیلد تست',
  devKey: 'VLD_TEST_0001',
};

const adapter = new MinLengthAdapter();
type Options = Parameters<MinLengthAdapter['create']>[0];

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

describe('MinLengthAdapter', () => {
  const options: Options = { min: 2 };

  it('is registered as ValidatorType.MIN_LENGTH', () => {
    expect(adapter.type).toBe(ValidatorType.MIN_LENGTH);
  });

  it.each<[unknown]>([['ab']])('accepts %p', async (value) => {
    expect(await check(options, value)).toEqual([]);
  });

  it.each<[unknown]>([['a']])(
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
    const errors = await check(options, 'a', {
      ...context,
      customMessage: 'پیام سفارشی',
    });
    expect(Object.values(errors[0].constraints ?? {})).toEqual(['پیام سفارشی']);
  });
});
