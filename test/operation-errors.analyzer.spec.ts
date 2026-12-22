import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import ts from 'typescript';
import {
  analyzeOperationErrors,
  isAppSourceFile,
} from '../src/error-docs/analyzer/operation-errors.analyzer';
import {
  main as analyzerMain,
  serializeOperationErrorDocs,
} from '../src/error-docs/analyzer/index';

describe('OperationErrorAnalyzer & CLI', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nest-analyzer-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('isAppSourceFile filters test dirs, specs, .d.ts, and excluded dirs', () => {
    const root = path.join(tmpDir, 'src');
    expect(isAppSourceFile(path.join(root, 'app.ts'), root)).toBe(true);
    expect(isAppSourceFile(path.join(root, 'app.spec.ts'), root)).toBe(false);
    expect(isAppSourceFile(path.join(root, 'app.test.ts'), root)).toBe(false);
    expect(isAppSourceFile(path.join(root, 'app.d.ts'), root)).toBe(false);
    expect(isAppSourceFile(path.join(root, 'test', 'helper.ts'), root)).toBe(false);
    expect(isAppSourceFile(path.join(root, '__tests__', 'helper.ts'), root)).toBe(false);
    expect(isAppSourceFile(path.join(root, 'modules', 'template', 'x.ts'), root)).toBe(false);
    expect(isAppSourceFile(path.join(tmpDir, 'other', 'app.ts'), root)).toBe(false);

    if (!ts.sys.useCaseSensitiveFileNames) {
      // Windows drive-letter casing regression
      const flipped = root.replace(/^[A-Za-z]:/, (d) =>
        d === d.toUpperCase() ? d.toLowerCase() : d.toUpperCase(),
      );
      expect(isAppSourceFile(path.join(flipped, 'app.ts'), root)).toBe(true);
    }
  });

  it('analyzes REST controllers, GraphQL resolvers, DTOs, interfaces, as const keyed tables, and CLI --check', () => {
    const srcDir = path.join(tmpDir, 'src');
    fs.mkdirSync(srcDir, { recursive: true });

    fs.writeFileSync(
      path.join(tmpDir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ES2022',
          module: 'CommonJS',
          experimentalDecorators: true,
          strict: false,
        },
        include: ['src/**/*.ts'],
      }),
    );

    // Optional fallback catalog with empty status string (regression: must NOT become status 0)
    fs.writeFileSync(
      path.join(srcDir, 'error-code.json'),
      JSON.stringify({
        items: [{ code: 'FALLBACK_1001', status: '', message: 'از کاتالوگ' }],
      }),
    );

    fs.writeFileSync(
      path.join(srcDir, 'error-code.enum.ts'),
      `
      export enum HttpStatus {
        BAD_REQUEST = 400,
        NOT_FOUND = 404,
        CONFLICT = 409,
      }
      export enum AppErrorCode {
        ORD_1001 = 'ORD_1001',
        ORD_1002 = 'ORD_1002',
        VLD_ORD_1001 = 'VLD_ORD_1001',
        RES_A_1001 = 'RES_A_1001',
        RES_B_1001 = 'RES_B_1001',
        FALLBACK_1001 = 'FALLBACK_1001',
      }
      export enum ResourceKind {
        A = 'A',
        B = 'B',
      }
      export const AppErrorCodeMap = {
        [AppErrorCode.ORD_1001]: { message: 'سفارش یافت نشد', status: HttpStatus.NOT_FOUND },
        [AppErrorCode.ORD_1002]: { message: 'تضاد', status: HttpStatus.CONFLICT },
      };
      export const RESOURCE_ERROR_CODES = {
        [ResourceKind.A]: AppErrorCode.RES_A_1001,
        [ResourceKind.B]: AppErrorCode.RES_B_1001,
      } as const;
      `,
    );

    fs.writeFileSync(
      path.join(srcDir, 'decorators.ts'),
      `
      export const Controller = (..._a: any[]) => (_t: any) => {};
      export const Post = (..._a: any[]) => (_t: any, _k?: any, _d?: any) => {};
      export const Body = () => (_t: any, _k?: any, _i?: any) => {};
      export const Resolver = () => (_t: any) => {};
      export const Mutation = (..._a: any[]) => (_t: any, _k?: any, _d?: any) => {};
      export const IsStringFa = (..._a: any[]) => (_t: any, _k?: any) => {};
      `,
    );

    fs.writeFileSync(
      path.join(srcDir, 'order.ts'),
      `
      import { Controller, Post, Body, Resolver, Mutation, IsStringFa } from './decorators';
      import { AppErrorCode, HttpStatus, ResourceKind, RESOURCE_ERROR_CODES } from './error-code.enum';

      export class CreateOrderDto {
        @IsStringFa({ fieldName: 'کد', devKey: AppErrorCode.VLD_ORD_1001 })
        code!: string;
      }

      export interface OrderPort {
        save(kind: ResourceKind): void;
      }

      export class OrderAdapter implements OrderPort {
        save(kind: ResourceKind): void {
          throw { devKey: RESOURCE_ERROR_CODES[kind], httpStatus: HttpStatus.NOT_FOUND as HttpStatus };
        }
      }

      @Controller('orders')
      export class OrderController {
        constructor(private readonly port: OrderPort) {}

        @Post('create')
        createOrder(@Body() _dto: CreateOrderDto) {
          this.port.save(ResourceKind.A);
          throw { devKey: AppErrorCode.ORD_1001 };
        }
      }

      @Resolver()
      export class OrderResolver {
        @Mutation('createOrderMutation')
        mutate() {
          throw { devKey: AppErrorCode.ORD_1002 };
        }

        @Mutation()
        fallbackOp() {
          throw { devKey: AppErrorCode.FALLBACK_1001 };
        }
      }
      `,
    );

    const docs = analyzeOperationErrors(tmpDir);
    expect(docs.rest['OrderController.createOrder']).toEqual({
      method: 'POST',
      path: 'create',
      // RES_A_1001 is included (ResourceKind.A is named), RES_B_1001 is NOT included!
      codes: ['ORD_1001', 'RES_A_1001', 'VLD_ORD_1001'],
    });
    expect(docs.graphql['createOrderMutation']).toEqual({
      type: 'Mutation',
      handler: 'OrderResolver.mutate',
      codes: ['ORD_1002'],
    });
    expect(docs.codes['ORD_1001']).toEqual({ status: 404, message: 'سفارش یافت نشد' });
    expect(docs.codes['RES_A_1001']).toEqual({ status: 404, message: '' });
    expect(docs.codes['VLD_ORD_1001']).toEqual({ status: 400, message: '' });
    // Regression: empty status in error-code.json stays null (not 0)
    expect(docs.codes['FALLBACK_1001']).toEqual({ status: null, message: 'از کاتالوگ' });

    // CLI main(): --check fails before write, write succeeds, --check passes after write
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      expect(analyzerMain(['--check'], tmpDir)).toBe(1);
      expect(analyzerMain([], tmpDir)).toBe(0);
      expect(analyzerMain(['--check'], tmpDir)).toBe(0);
      const written = fs.readFileSync(
        path.join(srcDir, 'error-code-operations.json'),
        'utf8',
      );
      expect(written).toBe(serializeOperationErrorDocs(docs));
    } finally {
      logSpy.mockRestore();
      errSpy.mockRestore();
    }
  });
});
