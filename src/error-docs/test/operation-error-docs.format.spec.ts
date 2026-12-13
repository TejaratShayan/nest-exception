import {
  markdownCell,
  operationErrorRows,
  operationErrorTable,
} from '../operation-error-docs.format';

import { makeOperationErrorDocs } from './helpers';

describe('operationErrorRows', () => {
  it('sorts by status, unfixed status last, then by devKey', () => {
    const rows = operationErrorRows(
      ['COMMON_1001', 'ENC_1003', 'VLD_ENC_1001', 'ENC_1001'],
      makeOperationErrorDocs(),
    );

    expect(rows.map((row) => row.code)).toEqual([
      'VLD_ENC_1001',
      'ENC_1001',
      'ENC_1003',
      'COMMON_1001',
    ]);
    expect(rows[1]).toEqual({
      code: 'ENC_1001',
      status: 404,
      message: 'مصوبه یافت نشد',
    });
  });

  it('gives a devKey missing from the document a null status and an empty message', () => {
    expect(operationErrorRows(['XYZ_1001'], makeOperationErrorDocs())).toEqual([
      { code: 'XYZ_1001', status: null, message: '' },
    ]);
  });

  it('does not change the list it is given', () => {
    const codes = ['ENC_1003', 'ENC_1001'];
    operationErrorRows(codes, makeOperationErrorDocs());
    expect(codes).toEqual(['ENC_1003', 'ENC_1001']);
  });
});

describe('markdownCell', () => {
  it('escapes pipes and flattens line breaks', () => {
    expect(markdownCell('a | b\r\n  c\nd')).toBe('a \\| b c d');
  });

  it('leaves plain text alone', () => {
    expect(markdownCell('مصوبه یافت نشد')).toBe('مصوبه یافت نشد');
  });
});

describe('operationErrorTable', () => {
  const rows = [
    { code: 'ENC_1001', status: 404, message: 'مصوبه یافت نشد' },
    { code: 'COMMON_1001', status: null, message: '' },
  ];

  it('prints devKey, status and message', () => {
    expect(operationErrorTable(rows, true)).toBe(
      [
        '| devKey | HTTP | message |',
        '|---|---|---|',
        '| ENC_1001 | 404 | مصوبه یافت نشد |',
        '| COMMON_1001 | - | - |',
      ].join('\n'),
    );
  });

  it('leaves the status column out when asked', () => {
    expect(operationErrorTable(rows, false)).toBe(
      [
        '| devKey | message |',
        '|---|---|',
        '| ENC_1001 | مصوبه یافت نشد |',
        '| COMMON_1001 | - |',
      ].join('\n'),
    );
  });

  it('is empty for no rows', () => {
    expect(operationErrorTable([], true)).toBe('');
  });
});
