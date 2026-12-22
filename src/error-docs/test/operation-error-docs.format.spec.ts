import {
  markdownCell,
  operationErrorRows,
  operationErrorTable,
} from '../operation-error-docs.format';

import { makeOperationErrorDocs } from './helpers';

describe('operationErrorRows', () => {
  it('sorts by status, unfixed status last, then by devKey', () => {
    const rows = operationErrorRows(
      ['COMMON_1001', 'DOC_1003', 'VLD_DOC_1001', 'DOC_1001'],
      makeOperationErrorDocs(),
    );

    expect(rows.map((row) => row.code)).toEqual([
      'VLD_DOC_1001',
      'DOC_1001',
      'DOC_1003',
      'COMMON_1001',
    ]);
    expect(rows[1]).toEqual({
      code: 'DOC_1001',
      status: 404,
      message: 'سند یافت نشد',
    });
  });

  it('gives a devKey missing from the document (including prototype keys) a null status and an empty message', () => {
    expect(
      operationErrorRows(['XYZ_1001', 'toString', 'constructor'], makeOperationErrorDocs()),
    ).toEqual([
      { code: 'constructor', status: null, message: '' },
      { code: 'toString', status: null, message: '' },
      { code: 'XYZ_1001', status: null, message: '' },
    ]);
  });

  it('does not change the list it is given', () => {
    const codes = ['DOC_1003', 'DOC_1001'];
    operationErrorRows(codes, makeOperationErrorDocs());
    expect(codes).toEqual(['DOC_1003', 'DOC_1001']);
  });
});

describe('markdownCell', () => {
  it('escapes pipes and flattens line breaks including standalone CR', () => {
    expect(markdownCell('a | b\r\n  c\nd\re')).toBe('a \\| b c d e');
  });

  it('leaves plain text alone', () => {
    expect(markdownCell('سند یافت نشد')).toBe('سند یافت نشد');
  });
});

describe('operationErrorTable', () => {
  const rows = [
    { code: 'DOC_1001', status: 404, message: 'سند یافت نشد' },
    { code: 'COMMON_1001', status: null, message: '' },
  ];

  it('prints devKey, status and message', () => {
    expect(operationErrorTable(rows, true)).toBe(
      [
        '| devKey | HTTP | message |',
        '|---|---|---|',
        '| DOC_1001 | 404 | سند یافت نشد |',
        '| COMMON_1001 | - | - |',
      ].join('\n'),
    );
  });

  it('leaves the status column out when asked', () => {
    expect(operationErrorTable(rows, false)).toBe(
      [
        '| devKey | message |',
        '|---|---|',
        '| DOC_1001 | سند یافت نشد |',
        '| COMMON_1001 | - |',
      ].join('\n'),
    );
  });

  it('is empty for no rows', () => {
    expect(operationErrorTable([], true)).toBe('');
  });
});
