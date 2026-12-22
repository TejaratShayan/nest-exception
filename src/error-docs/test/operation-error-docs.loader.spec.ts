import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import { Logger } from '@nestjs/common';
import {
  emptyOperationErrorDocs,
  loadOperationErrorDocs,
  OPERATION_ERROR_DOCS_FILE,
  operationErrorDocsCandidates,
} from '../operation-error-docs.loader';

import { makeOperationErrorDocs } from './helpers';

describe('loadOperationErrorDocs', () => {
  let dir: string;
  let warn: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'operation-error-docs-'));
    warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const write = (name: string, content: string): string => {
    const file = path.join(dir, name);
    fs.writeFileSync(file, content);
    return file;
  };

  it('reads the first candidate that exists', () => {
    const docs = makeOperationErrorDocs();
    const second = write('b.json', JSON.stringify(docs));

    expect(
      loadOperationErrorDocs([path.join(dir, 'missing.json'), second]),
    ).toEqual(docs);
    expect(warn).not.toHaveBeenCalled();
  });

  it('fills in a section the file leaves out', () => {
    const file = write('partial.json', JSON.stringify({ codes: {} }));

    expect(loadOperationErrorDocs([file])).toEqual(emptyOperationErrorDocs());
  });

  it('answers an empty document and warns when no file exists', () => {
    expect(loadOperationErrorDocs([path.join(dir, 'missing.json')])).toEqual(
      emptyOperationErrorDocs(),
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('npm run error-docs'),
    );
  });

  it('answers an empty document and logs the parse error with its stack for a broken file', () => {
    const file = write('broken.json', '{ not json');

    expect(loadOperationErrorDocs([file])).toEqual(emptyOperationErrorDocs());
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining(file),
      expect.stringContaining('SyntaxError'),
    );
  });

  it('reads an empty document when the standalone package has no generated consumer file', () => {
    const docs = loadOperationErrorDocs();

    expect(Object.keys(docs.graphql)).toEqual([]);
    expect(Object.keys(docs.rest)).toEqual([]);
  });

  it('skips a directory candidate and loads the next valid file', () => {
    const subDir = path.join(dir, 'subdir');
    fs.mkdirSync(subDir);
    const docs = makeOperationErrorDocs();
    const file = write('valid.json', JSON.stringify(docs));

    expect(loadOperationErrorDocs([subDir, file])).toEqual(docs);
    expect(error).not.toHaveBeenCalled();
  });

  it.each([
    ['null root', 'null'],
    ['array root', '[]'],
    ['non-object codes', JSON.stringify({ codes: 'bad' })],
    ['array rest', JSON.stringify({ rest: [] })],
  ])('rejects malformed JSON shape (%s) and returns empty docs', (_label, content) => {
    const file = write('bad-shape.json', content);

    expect(loadOperationErrorDocs([file])).toEqual(emptyOperationErrorDocs());
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining(file),
      expect.any(String),
    );
  });
});

describe('operationErrorDocsCandidates', () => {
  it('looks in src, in dist, and two folders above the compiled loader', () => {
    const base = path.join('C:', 'app', 'dist', 'common', 'error-docs');

    expect(operationErrorDocsCandidates(base)).toEqual([
      path.join(process.cwd(), 'src', OPERATION_ERROR_DOCS_FILE),
      path.join(process.cwd(), 'dist', OPERATION_ERROR_DOCS_FILE),
      path.resolve(base, '..', '..', OPERATION_ERROR_DOCS_FILE),
    ]);
  });

  it('defaults to the folder of the loader itself', () => {
    const candidates = operationErrorDocsCandidates();
    expect(candidates[2]).toBe(
      path.resolve(__dirname, '..', '..', '..', OPERATION_ERROR_DOCS_FILE),
    );
  });
});

describe('emptyOperationErrorDocs', () => {
  it('has no codes and no operations, and is a fresh object each call', () => {
    const first = emptyOperationErrorDocs();
    expect(first).toEqual({ codes: {}, rest: {}, graphql: {} });
    expect(emptyOperationErrorDocs()).not.toBe(first);
  });
});
