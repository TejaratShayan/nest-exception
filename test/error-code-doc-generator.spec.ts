import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  generateErrorCodeCatalog,
  generateErrorCodeJson,
  generateErrorCodeMarkdown,
  loadErrorCodeCatalog,
  writeErrorCodeMarkdown,
} from '../src/error-docs/error-code-doc-generator.util';

describe('error-code-doc-generator.util', () => {
  let tmpDir: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nest-errcode-gen-'));
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('returns empty array when src directory does not exist', () => {
    expect(generateErrorCodeCatalog(path.join(tmpDir, 'missing'))).toEqual([]);
  });

  it('harvests Record, ErrorCodeMap, defineErrorCodes, DTO decorators, and throw usages', () => {
    const srcDir = path.join(tmpDir, 'src');
    fs.mkdirSync(path.join(srcDir, 'enums'), { recursive: true });
    fs.mkdirSync(path.join(srcDir, 'orders'), { recursive: true });
    fs.mkdirSync(path.join(srcDir, 'test'), { recursive: true });

    fs.writeFileSync(
      path.join(srcDir, 'enums', 'order.enum.ts'),
      `
      export const OrderErrorCodeMap: ErrorCodeMap<OrderErrorCode> = defineErrorCodes({
        [OrderErrorCode.ORD_1001]: { message: "سفارش | یافت نشد", status: HttpStatus.NOT_FOUND },
        [OrderErrorCode.ORD_1002]: { message: 'تضاد', status: 409 },
      });
      `,
    );

    fs.writeFileSync(
      path.join(srcDir, 'orders', 'create-order.dto.ts'),
      `
      export class CreateOrderDto {
        @IsStringFa({
          fieldName: 'عنوان',
          devKey: OrderErrorCode.VLD_ORD_1001,
        })
        title: string;
      }
      `,
    );

    fs.writeFileSync(
      path.join(srcDir, 'orders', 'order.service.ts'),
      `
      export class OrderService {
        run() {
          throw new BaseException({
            devKey: OrderErrorCode.ORD_1001,
            message: 'سفارش | یافت نشد',
            propertyKey: 'orderId',
          });
        }
      }
      `,
    );

    // Must be ignored
    fs.writeFileSync(
      path.join(srcDir, 'test', 'ignored.ts'),
      `throw new BaseException({ devKey: OrderErrorCode.IGNORED_9999, message: 'x' });`,
    );
    fs.writeFileSync(
      path.join(srcDir, 'orders', 'types.d.ts'),
      `throw new BaseException({ devKey: OrderErrorCode.DTS_9999, message: 'x' });`,
    );

    const items = generateErrorCodeCatalog(srcDir);
    expect(items.map((i) => i.code)).toEqual(['ORD_1001', 'ORD_1002', 'VLD_ORD_1001']);
    expect(items[0]).toMatchObject({
      code: 'ORD_1001',
      status: '404',
      property: 'orderId',
      serviceName: 'orders/order.service.ts',
    });
    expect(items[1]).toMatchObject({
      code: 'ORD_1002',
      status: '409',
      message: 'تضاد',
    });
    expect(items[2]).toMatchObject({
      code: 'VLD_ORD_1001',
      status: '400',
      decorator: 'IsStringFa',
      field: 'عنوان',
      property: 'title',
    });

    // Markdown escapes pipes
    const md = generateErrorCodeMarkdown(items);
    expect(md).toContain('سفارش \\| یافت نشد');

    // JSON parses cleanly
    const json = JSON.parse(generateErrorCodeJson(items));
    expect(json.items).toHaveLength(3);

    // writeErrorCodeMarkdown writes both files and is idempotent
    writeErrorCodeMarkdown(srcDir);
    expect(fs.existsSync(path.join(srcDir, 'error-code.md'))).toBe(true);
    expect(fs.existsSync(path.join(srcDir, 'error-code.json'))).toBe(true);
    writeErrorCodeMarkdown(srcDir);

    // loadErrorCodeCatalog dynamically respects process.cwd()
    process.chdir(tmpDir);
    expect(loadErrorCodeCatalog()).toEqual(items);

    // Malformed / null error-code.json falls back to source scan instead of crashing
    fs.writeFileSync(path.join(srcDir, 'error-code.json'), 'null');
    expect(loadErrorCodeCatalog()).toEqual(items);

    fs.writeFileSync(path.join(srcDir, 'error-code.json'), '{broken');
    expect(loadErrorCodeCatalog()).toEqual(items);
  });
});
