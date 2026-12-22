import { OperationErrorDocs } from './operation-error-docs.types';

/**
 * One devKey of an operation, ready to print.
 *
 * @example
 * const row: OperationErrorRow = { code: 'DOC_1001', status: 404, message: 'سند یافت نشد' };
 */
export interface OperationErrorRow {
  code: string;
  /** `null` when the status is not fixed (it is that of the error being wrapped). */
  status: number | null;
  message: string;
}

/**
 * Turns an operation's devKeys into rows, sorted by status (unfixed last), then by devKey.
 *
 * @param codes - The devKeys of one operation.
 * @param docs - The whole document, for each devKey's status and message.
 * @returns One row per devKey. A devKey missing from `docs.codes` gets `null` and an empty message.
 *
 * @example
 * operationErrorRows(['DOC_1003', 'DOC_1001'], docs);
 * // [{ code: 'DOC_1001', status: 404, ... }, { code: 'DOC_1003', status: 404, ... }]
 */
export function operationErrorRows(
  codes: readonly string[],
  docs: OperationErrorDocs,
): OperationErrorRow[] {
  return codes
    .map((code) => {
      const info = Object.prototype.hasOwnProperty.call(docs.codes, code)
        ? docs.codes[code]
        : undefined;
      return {
        code,
        status: info?.status ?? null,
        message: info?.message ?? '',
      };
    })
    .sort(
      (a, b) =>
        (a.status ?? 999) - (b.status ?? 999) || a.code.localeCompare(b.code),
    );
}

/**
 * Makes a text safe inside a markdown table cell: no pipe, no line break.
 *
 * @param text - Any text.
 * @returns The text with `|` escaped and line breaks turned into spaces.
 *
 * @example
 * markdownCell('a | b\nc'); // 'a \\| b c'
 */
export function markdownCell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\s*(?:\r\n|\r|\n)\s*/g, ' ');
}

/**
 * A markdown table of devKeys, as both Swagger and GraphQL descriptions show it.
 *
 * @param rows - The rows, already sorted.
 * @param withStatus - Whether to print the status column. Swagger groups rows by status already.
 * @returns The table, or an empty string when there are no rows.
 *
 * @example
 * operationErrorTable([{ code: 'DOC_1001', status: 404, message: 'سند یافت نشد' }], true);
 * // '| devKey | HTTP | message |\n|---|---|---|\n| DOC_1001 | 404 | سند یافت نشد |'
 */
export function operationErrorTable(
  rows: readonly OperationErrorRow[],
  withStatus: boolean,
): string {
  if (rows.length === 0) {
    return '';
  }
  const header = withStatus
    ? '| devKey | HTTP | message |\n|---|---|---|'
    : '| devKey | message |\n|---|---|';
  const body = rows.map((row) =>
    withStatus
      ? `| ${markdownCell(row.code)} | ${row.status ?? '-'} | ${markdownCell(row.message) || '-'} |`
      : `| ${markdownCell(row.code)} | ${markdownCell(row.message) || '-'} |`,
  );
  return [header, ...body].join('\n');
}
