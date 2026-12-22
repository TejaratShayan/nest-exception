import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { searchDevKeysInDirectory, findDuplicateDevKeys, formatDuplicateResults, findDuplicateDevKeysInDirectory } from '../src';

describe('Gateway DevKey guard', () => {
  let dir: string;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nest-devkeys-')); });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));
  it('finds the same explicit code used in two files', () => {
    fs.writeFileSync(path.join(dir, 'a.ts'), 'throw new X({ devKey: XErrorCode.X_1001 });');
    fs.writeFileSync(path.join(dir, 'b.ts'), 'throw new X({ devKey: XErrorCode.X_1001 });');
    const result = findDuplicateDevKeys(searchDevKeysInDirectory(dir));
    expect(result.duplicates).toEqual(['XErrorCode.X_1001']);
    expect(formatDuplicateResults(result)).toContain('b.ts');
  });
  it('ignores tests, comments and forwarded keys', () => {
    fs.writeFileSync(path.join(dir, 'a.ts'), 'throw new X({ devKey: XErrorCode.X_1001 });\n// devKey: XErrorCode.X_1001\nconst x = { devKey: args.devKey };');
    fs.writeFileSync(path.join(dir, 'b.spec.ts'), 'throw new X({ devKey: XErrorCode.X_1001 });');
    expect(searchDevKeysInDirectory(dir)).toHaveLength(1);
    expect(findDuplicateDevKeysInDirectory(dir)).toBe('no duplicate devKeys found!');
  });
  it('fails when source directory is missing', () => {
    expect(() => searchDevKeysInDirectory(path.join(dir, 'missing'))).toThrow();
  });
  it('finds multiple devKeys on the same line', () => {
    fs.writeFileSync(
      path.join(dir, 'multi.ts'),
      'const a = [{ devKey: XErrorCode.X_1001 }, { devKey: XErrorCode.X_1001 }];',
    );
    const result = findDuplicateDevKeys(searchDevKeysInDirectory(dir));
    expect(result.duplicates).toEqual(['XErrorCode.X_1001']);
    expect(result.devKeyMap['XErrorCode.X_1001']).toHaveLength(2);
  });
  it('ignores inline comments, block comments without leading *, and .d.ts files', () => {
    fs.writeFileSync(
      path.join(dir, 'comments.ts'),
      [
        'const url = "https://example.com"; // devKey: XErrorCode.X_1001',
        '/* block start',
        'devKey: XErrorCode.X_1001',
        'block end */',
        'throw new X({ devKey: XErrorCode.X_1001 });',
      ].join('\n'),
    );
    fs.writeFileSync(
      path.join(dir, 'types.d.ts'),
      'export const x = { devKey: XErrorCode.X_1001 };',
    );
    const entries = searchDevKeysInDirectory(dir);
    expect(entries).toHaveLength(1);
    expect(findDuplicateDevKeys(entries).duplicates).toEqual([]);
  });
  it('handles prototype-like devKey names safely', () => {
    const result = findDuplicateDevKeys([
      { devKey: 'toString', file: 'a.ts', line: 'a' },
      { devKey: 'toString', file: 'b.ts', line: 'b' },
      { devKey: 'constructor', file: 'c.ts', line: 'c' },
    ]);
    expect(result.duplicates).toEqual(['toString']);
    expect(formatDuplicateResults(result)).toContain('toString');
  });
});
