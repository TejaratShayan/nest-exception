import {
  isErrorLogged,
  markErrorLogged,
} from '../src/error-logged.marker';

describe('error-logged marker', () => {
  it('an error is unmarked until it is marked', () => {
    const error = new Error('boom');

    expect(isErrorLogged(error)).toBe(false);
    markErrorLogged(error);
    expect(isErrorLogged(error)).toBe(true);
  });

  it('does not change what the error serializes or enumerates', () => {
    const error = Object.assign(new Error('boom'), { code: 'X1' });

    markErrorLogged(error);

    expect(Object.keys(error)).toEqual(['code']);
    expect(JSON.stringify({ ...error })).toBe('{"code":"X1"}');
  });

  it('marks one error without touching another', () => {
    const logged = new Error('a');
    const other = new Error('b');

    markErrorLogged(logged);

    expect(isErrorLogged(other)).toBe(false);
  });

  it.each([
    ['a string', 'boom'],
    ['null', null],
    ['undefined', undefined],
    ['a number', 42],
  ])('ignores %s without throwing', (_label, value) => {
    expect(() => markErrorLogged(value)).not.toThrow();
    expect(isErrorLogged(value)).toBe(false);
  });

  it('leaves a frozen error alone instead of throwing', () => {
    const frozen = Object.freeze(new Error('frozen'));

    expect(() => markErrorLogged(frozen)).not.toThrow();
    expect(isErrorLogged(frozen)).toBe(false);
  });
});
