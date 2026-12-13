import { IsUUIDAdapter } from '../../adapters/is-uuid.adapter';
import { ValidationContext } from '../../contracts/validator-context.interface';
import { ValidatorType } from '../../registry/validator.types';
import { validate, ValidationError } from 'class-validator';

const context: ValidationContext = {
  fieldName: 'فیلد تست',
  devKey: 'VLD_TEST_0001',
};

const adapter = new IsUUIDAdapter();
type Options = Parameters<IsUUIDAdapter['create']>[0];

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

describe('IsUUIDAdapter', () => {
  const options: Options = {};

  it('is registered as ValidatorType.IS_UUID', () => {
    expect(adapter.type).toBe(ValidatorType.IS_UUID);
  });

  it.each<[unknown]>([['3b241101-e2bb-4255-8caf-4136c566a962']])(
    'accepts %p',
    async (value) => {
      expect(await check(options, value)).toEqual([]);
    },
  );

  it.each<[unknown]>([['abc'], ['a8098c1a-f86e-11da-bd1a-00112444be1e']])(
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
    const errors = await check(options, 'abc', {
      ...context,
      customMessage: 'پیام سفارشی',
    });
    expect(Object.values(errors[0].constraints ?? {})).toEqual(['پیام سفارشی']);
  });
});
