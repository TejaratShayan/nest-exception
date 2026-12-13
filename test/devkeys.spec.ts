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
});
