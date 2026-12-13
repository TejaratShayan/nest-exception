#!/usr/bin/env node
import { searchDevKeysInDirectory, findDuplicateDevKeys, formatDuplicateResults } from './find-duplicate-dev-keys.util';

try {
  const dirs = process.argv.slice(2);
  const entries = (dirs.length ? dirs : ['src']).flatMap(searchDevKeysInDirectory);
  const result = findDuplicateDevKeys(entries);
  console.log(formatDuplicateResults(result));
  process.exitCode = result.duplicates.length ? 1 : 0;
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
