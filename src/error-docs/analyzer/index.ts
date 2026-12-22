#!/usr/bin/env node
/**
 * Writes `src/error-code-operations.json`: the devKeys every REST route and GraphQL operation can
 * answer with (see `operation-errors.analyzer.ts`). Swagger and the GraphQL schema are documented
 * from it at boot.
 *
 * Run it after any change that adds, removes or moves a throw, a validator, a step or a route.
 * `operation-errors.guard.spec.ts` fails while the file is stale.
 *
 * @example
 * npm run error-docs            # write the file
 * npm run error-docs -- --check # exit 1 when the file is stale, write nothing
 */
import * as fs from 'node:fs';
import * as path from 'node:path';

import {
  analyzeOperationErrors,
  PROJECT_ROOT,
} from './operation-errors.analyzer';

/** Where the document is written. */
export const OPERATION_ERROR_DOCS_PATH = path.join(
  PROJECT_ROOT,
  'src',
  'error-code-operations.json',
);

/**
 * The file content for a document: two-space JSON with a trailing newline.
 *
 * @param docs - The document from the analyzer.
 * @returns The text to write.
 *
 * @example
 * serializeOperationErrorDocs({ codes: {}, rest: {}, graphql: {} });
 * // '{\n  "codes": {},\n  "rest": {},\n  "graphql": {}\n}\n'
 */
export function serializeOperationErrorDocs(docs: object): string {
  return `${JSON.stringify(docs, null, 2)}\n`;
}

/**
 * Runs the analyzer and writes (or, with `--check`, compares) the file.
 *
 * @param args - The command-line arguments after the script name.
 * @returns The process exit code: 0, or 1 when `--check` finds the file stale.
 *
 * @example
 * process.exitCode = main(['--check']);
 */
export function main(
  args: readonly string[],
  projectRoot: string = process.cwd(),
): number {
  const started = Date.now();
  const outputPath = path.join(projectRoot, 'src', 'error-code-operations.json');
  const content = serializeOperationErrorDocs(analyzeOperationErrors(projectRoot));
  const existing = fs.existsSync(outputPath)
    ? fs.readFileSync(outputPath, 'utf8').replace(/\r\n/g, '\n')
    : '';
  const seconds = ((Date.now() - started) / 1000).toFixed(1);

  if (args.includes('--check')) {
    if (existing === content) {
      console.log(`error-code-operations.json is up to date (${seconds}s)`);
      return 0;
    }
    console.error(
      'error-code-operations.json is stale: run `npm run error-docs` and commit the result',
    );
    return 1;
  }

  if (existing !== content) {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, content, 'utf8');
    console.log(`wrote ${outputPath} (${seconds}s)`);
  } else {
    console.log(`error-code-operations.json unchanged (${seconds}s)`);
  }
  return 0;
}

if (require.main === module) {
  process.exitCode = main(process.argv.slice(2));
}
