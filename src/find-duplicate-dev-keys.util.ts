import * as fs from 'fs';
import * as path from 'path';

export interface DevKeyEntry {
  devKey: string;
  file: string;
  line: string;
}

export interface DuplicateResults {
  duplicates: string[];
  devKeyMap: Record<string, DevKeyEntry[]>;
}

function stripCommentsPreserveLines(source: string): string {
  let out = '';
  let i = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        out += '\n';
      }
      i++;
      continue;
    }

    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i += 2;
      } else {
        if (ch === '\n') out += '\n';
        i++;
      }
      continue;
    }

    if (inSingle || inDouble || inTemplate) {
      out += ch;
      if (ch === '\\' && i + 1 < source.length) {
        out += next;
        i += 2;
        continue;
      }
      if (inSingle && ch === "'") inSingle = false;
      else if (inDouble && ch === '"') inDouble = false;
      else if (inTemplate && ch === '`') inTemplate = false;
      i++;
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i += 2;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i += 2;
      continue;
    }
    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === '`') inTemplate = true;

    out += ch;
    i++;
  }

  return out;
}

export function searchDevKeysInDirectory(dir: string): DevKeyEntry[] {
  const devKeys: DevKeyEntry[] = [];

  const files = fs.readdirSync(dir, { withFileTypes: true });

  for (const file of files) {
    const filePath = path.join(dir, file.name);

    if (file.isDirectory()) {
      if (['test', '__tests__', 'node_modules', 'dist', '.git'].includes(file.name)) {
        continue;
      }
      const subDirDevKeys = searchDevKeysInDirectory(filePath);
      devKeys.push(...subDirDevKeys);
    } else if (
      file.name.endsWith('.ts') &&
      !file.name.endsWith('.d.ts') &&
      !file.name.endsWith('.spec.ts') &&
      !file.name.endsWith('.test.ts')
    ) {
      const content = fs.readFileSync(filePath, 'utf8');
      const strippedLines = stripCommentsPreserveLines(content).split('\n');
      const rawLines = content.split('\n');

      for (let idx = 0; idx < strippedLines.length; idx++) {
        const line = strippedLines[idx];
        const matches = line.matchAll(/devKey:\s*([A-Za-z0-9_]+\.[A-Za-z0-9_]+)/g);
        for (const match of matches) {
          const member = match[1].split('.')[1];
          if (/^devKey$/i.test(member)) {
            continue;
          }
          devKeys.push({
            devKey: match[1],
            file: filePath,
            line: rawLines[idx].trim(),
          });
        }
      }
    }
  }

  return devKeys;
}

export function findDuplicateDevKeys(
  allDevKeys: DevKeyEntry[],
): DuplicateResults {
  const devKeyMap: Record<string, DevKeyEntry[]> = Object.create(null);
  const duplicates: string[] = [];

  for (const entry of allDevKeys) {
    if (!devKeyMap[entry.devKey]) {
      devKeyMap[entry.devKey] = [entry];
    } else {
      devKeyMap[entry.devKey].push(entry);
      if (devKeyMap[entry.devKey].length === 2) {
        duplicates.push(entry.devKey);
      }
    }
  }

  return { duplicates, devKeyMap };
}

export function formatDuplicateResults(
  duplicateResults: DuplicateResults,
): string {
  const { duplicates, devKeyMap } = duplicateResults;
  let output = '=== DUPLICATE DEVKEYS FOUND ===\n';
  let haveDuplicates = false;
  for (const dupKey of duplicates) {
    haveDuplicates = true;
    output += `\nDuplicate devKey: ${dupKey}\n`;
    output += 'Found in:\n';
    for (const entry of devKeyMap[dupKey]) {
      output += `  ${entry.file}\n`;
      output += `    ${entry.line}\n`;
    }
  }

  if (!haveDuplicates) {
    return 'no duplicate devKeys found!';
  }
  return output;
}

export function findDuplicateDevKeysInDirectory(
  baseDir: string = path.join('src'),
): string {
  const allDevKeys = searchDevKeysInDirectory(baseDir);
  const duplicateResults = findDuplicateDevKeys(allDevKeys);
  return formatDuplicateResults(duplicateResults);
}
