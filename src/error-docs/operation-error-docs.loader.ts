import * as fs from 'node:fs';
import * as path from 'node:path';

import { Logger } from '@nestjs/common';
import { OperationErrorDocs } from './operation-error-docs.types';

/** The file `npm run error-docs` writes, next to `error-code.json`. */
export const OPERATION_ERROR_DOCS_FILE = 'error-code-operations.json';

/**
 * The places the file can be, in order: `src/` when running from source (`nest start`, tests),
 * and next to the compiled code, where `nest build` copies it (`nest-cli.json` assets).
 *
 * @param baseDir - The folder of the compiled loader. Defaults to this file's folder.
 * @returns Absolute candidate paths, the first existing one wins.
 *
 * @example
 * operationErrorDocsCandidates();
 * // ['C:/repo/src/error-code-operations.json', 'C:/repo/dist/error-code-operations.json', ...]
 */
export function operationErrorDocsCandidates(
  baseDir: string = __dirname,
): string[] {
  return [
    path.join(process.cwd(), 'src', OPERATION_ERROR_DOCS_FILE),
    path.join(process.cwd(), 'dist', OPERATION_ERROR_DOCS_FILE),
    path.resolve(baseDir, '..', '..', OPERATION_ERROR_DOCS_FILE),
  ];
}

/**
 * An empty document: what the app documents when the file is missing.
 *
 * @returns A document with no codes and no operations.
 *
 * @example
 * emptyOperationErrorDocs(); // { codes: {}, rest: {}, graphql: {} }
 */
export function emptyOperationErrorDocs(): OperationErrorDocs {
  return { codes: {}, rest: {}, graphql: {} };
}

/**
 * Reads `error-code-operations.json`: which devKeys every REST route and GraphQL operation can
 * answer with. Swagger and the GraphQL schema are built from it at boot.
 *
 * A missing or unreadable file never stops the app: the error is logged with its stack and the
 * documents are built without error lists. Run `npm run error-docs` to write the file.
 *
 * @param candidates - Where to look, first match wins. Defaults to
 * {@link operationErrorDocsCandidates}.
 * @returns The document, or an empty one when no candidate can be read.
 *
 * @example
 * const docs = loadOperationErrorDocs();
 * docs.graphql.gateway_createAccessRule?.codes; // ['RULE_1001', ...]
 */
export function loadOperationErrorDocs(
  candidates: string[] = operationErrorDocsCandidates(),
): OperationErrorDocs {
  const logger = new Logger('OperationErrorDocs');
  const file = candidates.find((candidate) => fs.existsSync(candidate));
  if (!file) {
    logger.warn(
      `${OPERATION_ERROR_DOCS_FILE} not found; Swagger and GraphQL are documented without error lists. Run npm run error-docs.`,
    );
    return emptyOperationErrorDocs();
  }
  try {
    const parsed = JSON.parse(
      fs.readFileSync(file, 'utf8'),
    ) as Partial<OperationErrorDocs>;
    return {
      codes: parsed.codes ?? {},
      rest: parsed.rest ?? {},
      graphql: parsed.graphql ?? {},
    };
  } catch (error) {
    logger.error(
      `could not read ${file}; Swagger and GraphQL are documented without error lists`,
      error instanceof Error ? error.stack : String(error),
    );
    return emptyOperationErrorDocs();
  }
}
