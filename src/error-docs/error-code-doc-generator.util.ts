import * as fs from 'fs';
import * as path from 'path';
import { markdownCell } from './operation-error-docs.format';

function getSrcRoot(rootDir?: string): string {
  return rootDir ? path.resolve(rootDir) : path.resolve(process.cwd(), 'src');
}

export interface ErrorCodeCatalogItem {
  code: string;
  status: string;
  message: string;
  decorator: string;
  field: string;
  property: string;
  serviceName: string;
}

export interface ErrorCodeCatalog {
  items: ErrorCodeCatalogItem[];
}

type CodeMeta = ErrorCodeCatalogItem;

const STATUS_NUM: Record<string, string> = {
  CONTINUE: '100',
  PROCESSING: '102',
  OK: '200',
  CREATED: '201',
  ACCEPTED: '202',
  NO_CONTENT: '204',
  RESET_CONTENT: '205',
  PARTIAL_CONTENT: '206',
  MOVED_PERMANENTLY: '301',
  FOUND: '302',
  SEE_OTHER: '303',
  NOT_MODIFIED: '304',
  TEMPORARY_REDIRECT: '307',
  PERMANENT_REDIRECT: '308',
  BAD_REQUEST: '400',
  UNAUTHORIZED: '401',
  PAYMENT_REQUIRED: '402',
  FORBIDDEN: '403',
  NOT_FOUND: '404',
  METHOD_NOT_ALLOWED: '405',
  NOT_ACCEPTABLE: '406',
  REQUEST_TIMEOUT: '408',
  CONFLICT: '409',
  GONE: '410',
  LENGTH_REQUIRED: '411',
  PRECONDITION_FAILED: '412',
  PAYLOAD_TOO_LARGE: '413',
  URI_TOO_LONG: '414',
  UNSUPPORTED_MEDIA_TYPE: '415',
  RANGE_NOT_SATISFIABLE: '416',
  EXPECTATION_FAILED: '417',
  UNPROCESSABLE_ENTITY: '422',
  FAILED_DEPENDENCY: '424',
  UPGRADE_REQUIRED: '426',
  PRECONDITION_REQUIRED: '428',
  TOO_MANY_REQUESTS: '429',
  REQUEST_HEADER_FIELDS_TOO_LARGE: '431',
  UNAVAILABLE_FOR_LEGAL_REASONS: '451',
  INTERNAL_SERVER_ERROR: '500',
  NOT_IMPLEMENTED: '501',
  BAD_GATEWAY: '502',
  SERVICE_UNAVAILABLE: '503',
  GATEWAY_TIMEOUT: '504',
  HTTP_VERSION_NOT_SUPPORTED: '505',
};

function normalizeStatus(raw: string): string {
  const name = raw.trim().replace(/^HttpStatus\./, '');
  return STATUS_NUM[name] ?? name;
}

function toServiceName(file: string, root: string): string {
  return path.relative(root, file).replace(/\\/g, '/');
}

function isErrorEnumFile(fileOrServiceName: string): boolean {
  const normalized = fileOrServiceName.replace(/\\/g, '/');
  return (
    /\/enums\/.+\.enum\.ts$/.test(normalized) ||
    /error-code\.enum\.ts$/.test(normalized)
  );
}

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (
        ['test', '__tests__', 'node_modules', 'dist', '.git'].includes(
          entry.name,
        )
      ) {
        continue;
      }
      out.push(...walk(full));
      continue;
    }
    if (
      entry.name.endsWith('.ts') &&
      !entry.name.endsWith('.d.ts') &&
      !entry.name.endsWith('.spec.ts') &&
      !entry.name.endsWith('.test.ts')
    ) {
      out.push(full);
    }
  }
  return out;
}

interface EnumMaps {
  status: Map<string, string>;
  msg: Map<string, string>;
}

function harvestEnumMaps(file: string, maps: EnumMaps): void {
  const text = fs.readFileSync(file, 'utf8');
  const blockRe =
    /export const \w+(?:\s*:\s*(?:Record|ErrorCodeMap)<[\s\S]*?)?\s*=\s*(?:defineErrorCodes\s*\(\s*)?\{([\s\S]*?)\n[ \t]*\}(?:\s*\))?/g;
  let m: RegExpExecArray | null;
  while ((m = blockRe.exec(text)) !== null) {
    const body = m[1];
    const recRe = /(?:\[\s*\w+\.([A-Z0-9_]+)\]|([A-Z0-9_]+)):\s*\{([^}]*)\}/g;
    let rec: RegExpExecArray | null;
    while ((rec = recRe.exec(body)) !== null) {
      const code = rec[1] || rec[2];
      const props = rec[3];
      const msgMatch =
        props.match(/message:\s*'([^']*)'/) ||
        props.match(/message:\s*"([^"]*)"/);
      const stMatch = props.match(/status:\s*([A-Za-z0-9_.[\]'"]+)/);
      if (msgMatch) maps.msg.set(code, msgMatch[1]);
      if (stMatch && (/HttpStatus/.test(stMatch[1]) || /^\d{3}$/.test(stMatch[1]))) {
        maps.status.set(code, normalizeStatus(stMatch[1]));
      }
    }
  }
}

function readDecoratorBlock(
  lines: string[],
  start: number,
): { text: string; lines: number } {
  let depth = 0;
  let i = start;
  const chunk: string[] = [];
  for (; i < lines.length; i++) {
    const line = lines[i];
    chunk.push(line);
    for (const ch of line) {
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
    }
    if (depth <= 0) break;
  }
  return { text: chunk.join(' '), lines: chunk.length };
}

function extractDtoRows(text: string, serviceName: string): CodeMeta[] {
  const lines = text.split('\n');
  const rows: CodeMeta[] = [];
  let decorators: Array<{ name: string; field: string; code: string }> = [];

  const flush = (property: string) => {
    for (const d of decorators) {
      if (!d.code) continue;
      rows.push({
        code: d.code,
        status: '',
        message: '',
        decorator: d.name,
        field: d.field,
        property,
        serviceName,
      });
    }
    decorators = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    const decOpen = line.match(/^\s*@([A-Za-z_]\w*)\s*\(/);
    if (decOpen) {
      const name = decOpen[1];
      const { text, lines: span } = readDecoratorBlock(lines, i);
      const codeMatch = text.match(/devKey:\s*(\w+\.([A-Z0-9_]+))/);
      const fieldMatch = text.match(/fieldName:\s*'([^']*)'/);
      decorators.push({
        name,
        field: fieldMatch ? fieldMatch[1] : '',
        code: codeMatch ? codeMatch[2] : '',
      });
      i += span - 1;
      continue;
    }

    const propRe = /^\s*([a-zA-Z_]\w*)\??\s*[:=]/;
    const propMatch = line.match(propRe);
    const trimmed = line.trim();
    const isDecl =
      propMatch &&
      !trimmed.startsWith('@') &&
      !/^(import|export|const|let|var|type|interface|enum|class|function|async|return|throw|constructor)/.test(
        trimmed,
      );
    if (isDecl) {
      flush(propMatch[1]);
    }
  }
  flush('');

  return rows;
}

function extractUsageRows(text: string, serviceName: string): CodeMeta[] {
  const rows: CodeMeta[] = [];
  const re = /(?:throw\s+new\s+\w+|super)\s*\(\s*\{([\s\S]*?)\}\s*\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const body = m[1];
    const msgMatch =
      body.match(/message:\s*'([^']*)'/) || body.match(/message:\s*"([^"]*)"/);
    const templateMessage = body.match(/message:\s*`([^`]*)`/);
    const extractedMessage =
      msgMatch?.[1] ||
      (templateMessage?.[1] && !templateMessage[1].includes('${')
        ? templateMessage[1]
        : '');
    const propMatch = body.match(/propertyKey:\s*'([^']*)'/);
    const codes = new Set<string>();
    const direct = body.match(/devKey:\s*\w+\.([A-Z0-9_]+)/);
    if (direct) {
      codes.add(direct[1]);
    }
    const enumCodes = body.matchAll(/\b\w*ErrorCode\.([A-Z0-9_]+)\b/g);
    for (const enumCode of enumCodes) {
      codes.add(enumCode[1]);
    }
    for (const code of codes) {
      rows.push({
        code,
        status: '',
        message: extractedMessage,
        decorator: '-',
        field: '-',
        property: propMatch ? propMatch[1] : '-',
        serviceName,
      });
    }
  }
  return rows;
}

function score(a: CodeMeta): number {
  return (
    (a.decorator && a.decorator !== '-' ? 1 : 0) +
    (a.field ? 1 : 0) +
    (a.property && a.property !== '-' ? 1 : 0) +
    a.message.length +
    (a.serviceName ? 1 : 0)
  );
}

function resolveItem(raw: CodeMeta, maps: EnumMaps): ErrorCodeCatalogItem {
  const status =
    raw.status ||
    maps.status.get(raw.code) ||
    (raw.code.startsWith('VLD_') ? '400' : '-');
  const message =
    raw.message ||
    maps.msg.get(raw.code) ||
    (raw.field ? `${raw.field} نامعتبر است` : '-');
  const serviceName =
    raw.serviceName && !isErrorEnumFile(raw.serviceName)
      ? raw.serviceName
      : '-';
  return {
    code: raw.code,
    status,
    message: message.trim(),
    decorator: raw.decorator || '-',
    field: raw.field || '-',
    property: raw.property || '-',
    serviceName,
  };
}

export function generateErrorCodeCatalog(
  rootDir?: string,
): ErrorCodeCatalogItem[] {
  const root = getSrcRoot(rootDir);
  const files = walk(root);
  const maps: EnumMaps = {
    status: new Map(),
    msg: new Map(),
  };
  for (const f of files) harvestEnumMaps(f, maps);

  const collected = new Map<string, CodeMeta>();

  for (const f of files) {
    if (isErrorEnumFile(f)) {
      continue;
    }
    const text = fs.readFileSync(f, 'utf8');
    const serviceName = toServiceName(f, root);
    const rows = [
      ...extractDtoRows(text, serviceName),
      ...extractUsageRows(text, serviceName),
    ];
    for (const r of rows) {
      if (!r.code) continue;
      const existing = collected.get(r.code);
      if (!existing) {
        collected.set(r.code, r);
        continue;
      }
      if (score(r) > score(existing)) collected.set(r.code, r);
    }
  }

  for (const code of maps.msg.keys()) {
    if (!collected.has(code)) {
      collected.set(code, {
        code,
        status: '',
        message: '',
        decorator: '-',
        field: '-',
        property: '-',
        serviceName: '-',
      });
    }
  }

  return [...collected.values()]
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((row) => resolveItem(row, maps));
}

export function generateErrorCodeMarkdown(
  items: ErrorCodeCatalogItem[] = generateErrorCodeCatalog(),
): string {
  const header = `# NEST_INFRA Error Codes\n\n| code | http status | message | decorator | field | property | serviceName |\n|---|---|---|---|---|---|---|\n`;
  const body = items
    .map(
      (r) =>
        `| ${markdownCell(r.code)} | ${markdownCell(r.status)} | ${markdownCell(r.message)} | ${markdownCell(r.decorator)} | ${markdownCell(r.field)} | ${markdownCell(r.property)} | ${markdownCell(r.serviceName)} |`,
    )
    .join('\n');

  return header + body + '\n';
}

export function generateErrorCodeJson(
  items: ErrorCodeCatalogItem[] = generateErrorCodeCatalog(),
): string {
  const catalog: ErrorCodeCatalog = { items };
  return `${JSON.stringify(catalog, null, 2)}\n`;
}

function writeIfChanged(filePath: string, contents: string): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const existing = fs.existsSync(filePath)
    ? fs.readFileSync(filePath, 'utf8')
    : '';
  if (existing !== contents) fs.writeFileSync(filePath, contents, 'utf8');
}

export function writeErrorCodeMarkdown(rootDir?: string): string {
  const root = getSrcRoot(rootDir);
  const items = generateErrorCodeCatalog(root);
  const md = generateErrorCodeMarkdown(items);
  const json = generateErrorCodeJson(items);
  writeIfChanged(path.join(root, 'error-code.md'), md);
  writeIfChanged(path.join(root, 'error-code.json'), json);
  return md;
}

export function resolveErrorCodeJsonPath(): string | null {
  const fromUtils = path.resolve(__dirname, '..', '..', 'error-code.json');
  const candidates = [
    path.join(process.cwd(), 'src', 'error-code.json'),
    path.join(process.cwd(), 'error-code.json'),
    fromUtils,
    // nest build copies error-code.json next to the compiled code (nest-cli "assets" entry),
    // so at runtime it sits in dist/ beside main.js.
    path.join(__dirname, 'error-code.json'),
  ];
  return (
    candidates.find(
      (candidate) =>
        fs.existsSync(candidate) && fs.statSync(candidate).isFile(),
    ) ?? null
  );
}

export function loadErrorCodeCatalog(): ErrorCodeCatalogItem[] {
  const jsonPath = resolveErrorCodeJsonPath();
  if (jsonPath) {
    try {
      const parsed: unknown = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      if (
        parsed &&
        typeof parsed === 'object' &&
        Array.isArray((parsed as ErrorCodeCatalog).items)
      ) {
        return (parsed as ErrorCodeCatalog).items;
      }
    } catch {
      // Fall back to generating from source.
    }
  }
  return generateErrorCodeCatalog();
}
