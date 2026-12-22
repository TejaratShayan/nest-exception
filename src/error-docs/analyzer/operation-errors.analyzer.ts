/**
 * Works out, for every REST route and every GraphQL operation of Gateway, which devKeys it can
 * answer with. The result is `src/error-code-operations.json`, which Swagger and the GraphQL schema
 * read at boot (see `src/common/error-docs`).
 *
 * How a handler is followed, with the TypeScript compiler's type checker:
 * - the handler body, every function and method it calls, and what those call in turn. A call on
 *   an interface or abstract method (a port, a repository) follows every class that implements it;
 * - `compiler.compile('<key>')` follows the workflow registered under that key, and every step its
 *   constructor receives;
 * - `new X()` follows X's constructor chain and its framework hooks (`transform`, `canActivate`,
 *   `intercept`, `use`, `catch`), so a pipe or guard built inline counts;
 * - the decorators on the handler and its class (guards, pipes, `GatewayController`,
 *   `ValidateGraphqlInput`), the global guards and interceptors (`APP_GUARD`, `APP_INTERCEPTOR`,
 *   `app.useGlobalGuards`), the middlewares and, for REST, the global exception filter;
 * - the request DTO (`@Body`, `@Query`, `@Param`, `@Args`): the devKey of every validator on its
 *   properties, and on nested DTOs marked with a `ValidateNested` decorator.
 *
 * A devKey is collected wherever the followed code names it: a member of an `*ErrorCode` enum, a
 * string literal that is a known devKey, or the value of a `devKey:` property (a lookup into a
 * constant table such as `RESOURCE_ERROR_CODES[app]` counts every value in the table).
 *
 * The list is an over-approximation by design: a branch that never runs for this route still
 * counts, and so does every implementation of a port the route calls. It never misses a devKey the
 * followed code names; what it cannot see is a devKey built at run time from a template string.
 *
 * @example
 * const docs = analyzeOperationErrors();
 * docs.rest['OrderController.cancelOrder'].codes;
 * // ['COMMON_1001', 'DOC_1001', 'DOC_1002', ..., 'VLD_DOC_1001']
 */
import * as fs from 'node:fs';
import * as path from 'node:path';

import type {
  GraphqlOperationErrors,
  OperationErrorCode,
  OperationErrorDocs,
  RestOperationErrors,
} from '../operation-error-docs.types';
import ts from 'typescript';

/** The repository root, two folders up from `tools/error-docs/`. */
export const PROJECT_ROOT = process.cwd();

/**
 * Source folders (relative to `src/`) that are never registered in the app and therefore have no
 * reachable route: `modules/template` is the copy-paste boilerplate.
 */
export const EXCLUDED_SOURCE_DIRS = ['modules/template'] as const;

/** Methods the framework calls on an object built with `new`: pipes, guards, interceptors, … */
const FRAMEWORK_HOOKS = new Set([
  'transform',
  'canActivate',
  'intercept',
  'use',
  'catch',
]);

/** REST method decorators besides `ApiEndpoint`, and the HTTP method each stands for. */
const HTTP_METHOD_DECORATORS: Record<string, string> = {
  Get: 'GET',
  Post: 'POST',
  Put: 'PUT',
  Patch: 'PATCH',
  Delete: 'DELETE',
  All: 'ALL',
};

/**
 * Interfaces and base classes the engine calls generically, on whichever implementation it was
 * handed. Following every implementation would put every step of the app on every route, so a
 * call through these is not followed; the concrete classes are reached another way (a workflow's
 * steps through `compiler.compile`).
 */
export const GENERIC_DISPATCH_TYPES = new Set([
  'WorkflowStep',
  'WorkflowDefinition',
  'AbstractUseCase',
]);

/** Parameter decorators whose argument is validated against its DTO class. */
const VALIDATED_PARAM_DECORATORS = new Set(['Body', 'Query', 'Param', 'Args']);

/** A ts node whose body the analyzer can walk: a function, a method, or a whole class. */
type Walkable = ts.Node;

/** What one walkable node names directly: devKeys, and the nodes it hands control to. */
interface DirectFacts {
  codes: Set<string>;
  /** devKeys read from a table keyed by an enum; each counts only when its key is on the path. */
  keyedCodes: Set<string>;
  /** Members of a key enum the node names, as `<Enum>.<member>`, for example `CoreApp.USER`. */
  keys: Set<string>;
  callees: Set<Walkable>;
}

/** Where a middleware applies. */
interface MiddlewareEntry {
  cls: ts.ClassDeclaration;
  /** True when the `.apply()` chain has an `.exclude()`: applied to prefixed REST routes only. */
  prefixedRestOnly: boolean;
}

/**
 * Says whether a file is application source the analyzer should index: under `src/`, not a spec,
 * not in a `test` folder, and not in an excluded folder.
 *
 * @param fileName - An absolute file name, with either slash.
 * @param srcRoot - The absolute `src` folder.
 * @returns True for application source.
 *
 * @example
 * isAppSourceFile('C:/repo/src/modules/user/user.module.ts', 'C:/repo/src'); // true
 * isAppSourceFile('C:/repo/src/modules/user/test/helpers.ts', 'C:/repo/src'); // false
 */
export function isAppSourceFile(fileName: string, srcRoot: string): boolean {
  const normalized = fileName.replace(/\\/g, '/');
  const root = srcRoot.replace(/\\/g, '/').replace(/\/$/, '') + '/';
  const matchesRoot = ts.sys.useCaseSensitiveFileNames
    ? normalized.startsWith(root)
    : normalized.toLowerCase().startsWith(root.toLowerCase());
  if (!matchesRoot || !normalized.endsWith('.ts')) {
    return false;
  }
  if (
    normalized.endsWith('.d.ts') ||
    /\.spec\.ts$|\.test\.ts$/.test(normalized)
  ) {
    return false;
  }
  const relative = normalized.slice(root.length);
  if (/(^|\/)(test|__tests__)\//.test(relative)) {
    return false;
  }
  return !EXCLUDED_SOURCE_DIRS.some(
    (dir) => relative === dir || relative.startsWith(dir + '/'),
  );
}

/**
 * Builds a TypeScript program over Gateway's application source, with the compiler options of the
 * root `tsconfig.json` (so the `@nest-infra/gateway/*` alias resolves).
 *
 * @param projectRoot - The repository root. Defaults to this repository.
 * @returns A program with a working type checker. Nothing is emitted.
 * @throws If `tsconfig.json` cannot be read.
 *
 * @example
 * const program = createGatewayProgram();
 * program.getTypeChecker();
 */
export function createGatewayProgram(
  projectRoot: string = PROJECT_ROOT,
): ts.Program {
  const configPath = path.join(projectRoot, 'tsconfig.json');
  const read = ts.readConfigFile(configPath, (file) => ts.sys.readFile(file));
  if (read.error) {
    throw new Error(
      `cannot read ${configPath}: ${ts.flattenDiagnosticMessageText(read.error.messageText, '\n')}`,
    );
  }
  const parsed = ts.parseJsonConfigFileContent(
    read.config,
    ts.sys,
    projectRoot,
  );
  const srcRoot = path.join(projectRoot, 'src');
  const roots = parsed.fileNames.filter((file) =>
    isAppSourceFile(file, srcRoot),
  );
  return ts.createProgram(roots, {
    ...parsed.options,
    noEmit: true,
    incremental: false,
    declaration: false,
    sourceMap: false,
  });
}

/**
 * Reads the decorator name of a decorator node: `Get` for `@Get('x')`, `Public` for `@Public`.
 *
 * @param decorator - The decorator node.
 * @returns The name, or an empty string for an expression that has none.
 *
 * @example
 * decoratorName(decorator); // 'ApiEndpoint'
 */
export function decoratorName(decorator: ts.Decorator): string {
  let expression = decorator.expression;
  if (ts.isCallExpression(expression)) {
    expression = expression.expression;
  }
  if (ts.isIdentifier(expression)) {
    return expression.text;
  }
  if (ts.isPropertyAccessExpression(expression)) {
    return expression.name.text;
  }
  return '';
}

/** The decorators of a node, or an empty list. */
function decoratorsOf(node: ts.Node): readonly ts.Decorator[] {
  return ts.canHaveDecorators(node) ? (ts.getDecorators(node) ?? []) : [];
}

/** The first argument of a decorator call, if it is an object literal. */
function decoratorOptions(
  decorator: ts.Decorator,
): ts.ObjectLiteralExpression | undefined {
  const expression = decorator.expression;
  if (!ts.isCallExpression(expression)) {
    return undefined;
  }
  return expression.arguments.find(ts.isObjectLiteralExpression);
}

/** The initializer of a named property in an object literal. */
function propertyInitializer(
  literal: ts.ObjectLiteralExpression | undefined,
  name: string,
): ts.Expression | undefined {
  if (!literal) {
    return undefined;
  }
  for (const property of literal.properties) {
    if (ts.isPropertyAssignment(property) && property.name.getText() === name) {
      return property.initializer;
    }
  }
  return undefined;
}

/**
 * The analyzer. Build it once per program; `analyze()` returns the whole document.
 *
 * @example
 * const analyzer = new OperationErrorAnalyzer(createGatewayProgram());
 * const docs = analyzer.analyze();
 */
export class OperationErrorAnalyzer {
  private readonly checker: ts.TypeChecker;
  private readonly srcRoot: string;
  private readonly files: ts.SourceFile[];

  /** Classes that extend or implement a class or interface, keyed by that symbol. */
  private readonly implementors = new Map<ts.Symbol, ts.ClassDeclaration[]>();
  /** Workflow classes by workflow key. */
  private readonly workflows = new Map<string, ts.ClassDeclaration>();
  /** Every devKey the source declares. */
  private readonly knownCodes = new Set<string>();
  /** Status and message from the `*ErrorCodeMap` tables. */
  private readonly mapInfo = new Map<string, Partial<OperationErrorCode>>();
  /** Status and message from the `{ devKey, message, httpStatus }` literal of a throw site. */
  private readonly siteInfo = new Map<string, Partial<OperationErrorCode>>();
  /** devKeys read from an enum-keyed table, with the `<Enum>.<member>` key each belongs to. */
  private readonly keyedCodes = new Map<string, string>();
  /** The enums such tables are keyed by, for example `CoreApp`. */
  private readonly keyEnums = new Set<string>();
  /** The tables themselves: reading one names every key, so it never counts as naming them. */
  private readonly keyedTables = new Set<ts.Node>();
  /** What a constant's initializer names, cached per initializer. */
  private readonly dataFactsCache = new Map<ts.Node, DirectFacts>();
  /** Status and message from `src/error-code.json`, the regex-built catalog, as a last resort. */
  private readonly catalogInfo = new Map<string, Partial<OperationErrorCode>>();

  private readonly globalGuards: ts.ClassDeclaration[] = [];
  /**
   * Guards registered with `app.useGlobalGuards` that only act on a product-prefixed REST route
   * (`GatewayController` with `usePrefix`, not `@Public`). `ProductGuard` is one: it returns
   * without a lookup for GraphQL and for a route with no `:productSlug`/`:chainSlug`, so its codes
   * must not be listed on those operations.
   */
  private readonly prefixedRestGuards: ts.ClassDeclaration[] = [];
  private readonly globalInterceptors: ts.ClassDeclaration[] = [];
  private readonly globalFilters: ts.ClassDeclaration[] = [];
  private readonly middlewares: MiddlewareEntry[] = [];

  private readonly factsCache = new Map<Walkable, DirectFacts>();

  /**
   * @param program - A program over Gateway's source, usually from {@link createGatewayProgram}.
   * @param projectRoot - The repository root; `src/` and `src/error-code.json` are read from it.
   */
  constructor(
    private readonly program: ts.Program,
    projectRoot: string = PROJECT_ROOT,
  ) {
    this.checker = program.getTypeChecker();
    this.srcRoot = path.join(projectRoot, 'src');
    this.files = program
      .getSourceFiles()
      .filter((file) => isAppSourceFile(file.fileName, this.srcRoot));
    this.loadCatalog(path.join(this.srcRoot, 'error-code.json'));
    this.index();
  }

  /**
   * Follows every REST route and GraphQL operation and returns the document.
   *
   * @returns The document `src/error-code-operations.json` holds, keys and codes sorted.
   *
   * @example
   * const docs = new OperationErrorAnalyzer(createGatewayProgram()).analyze();
   * Object.keys(docs.graphql).length; // 171
   */
  analyze(): OperationErrorDocs {
    const rest: Record<string, RestOperationErrors> = {};
    const graphql: Record<string, GraphqlOperationErrors> = {};
    const used = new Set<string>();

    for (const file of this.files) {
      for (const statement of file.statements) {
        if (!ts.isClassDeclaration(statement) || !statement.name) {
          continue;
        }
        const classDecorators = decoratorsOf(statement).map(decoratorName);
        if (
          classDecorators.includes('GatewayController') ||
          classDecorators.includes('Controller')
        ) {
          this.analyzeController(statement, rest, used);
        }
        if (classDecorators.includes('Resolver')) {
          this.analyzeResolver(statement, graphql, used);
        }
      }
    }

    const codes: Record<string, OperationErrorCode> = {};
    for (const code of [...used].sort()) {
      codes[code] = this.describeCode(code);
    }

    return {
      codes,
      rest: sortRecord(rest),
      graphql: sortRecord(graphql),
    };
  }

  // ───────────────────────────── indexing ─────────────────────────────

  private loadCatalog(file: string): void {
    if (!fs.existsSync(file)) {
      return;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as {
        items?: Array<{ code: string; status: string; message: string }>;
      } | null;
      for (const item of parsed?.items ?? []) {
        const rawStatus = typeof item.status === 'string' ? item.status.trim() : '';
        const status = rawStatus !== '' ? Number(rawStatus) : NaN;
        this.catalogInfo.set(item.code, {
          ...(Number.isInteger(status) && status > 0 && { status }),
          ...(item.message && item.message !== '-' && { message: item.message }),
        });
      }
    } catch {
      // Optional fallback catalog is malformed; ignore and rely on source analysis.
    }
  }

  private index(): void {
    // Enums first: the devKey set is needed to recognise string literals later.
    for (const file of this.files) {
      this.forEachNode(file, (node) => {
        if (ts.isEnumDeclaration(node) && /ErrorCode$/.test(node.name.text)) {
          for (const member of node.members) {
            const value = this.checker.getConstantValue(member);
            if (typeof value === 'string') {
              this.knownCodes.add(value);
            }
          }
        }
      });
    }

    for (const file of this.files) {
      this.forEachNode(file, (node) => {
        if (ts.isClassDeclaration(node) && node.name) {
          this.indexClass(node);
        } else if (ts.isObjectLiteralExpression(node)) {
          this.indexObjectLiteral(node);
        } else if (
          ts.isCallExpression(node) &&
          ts.isPropertyAccessExpression(node.expression)
        ) {
          this.indexAppWiring(node, node.expression.name.text);
        }
      });
    }
    this.indexGlobalProviders();
  }

  private indexClass(node: ts.ClassDeclaration): void {
    for (const clause of node.heritageClauses ?? []) {
      for (const type of clause.types) {
        const symbol = this.symbolOf(type.expression);
        if (!symbol) {
          continue;
        }
        const list = this.implementors.get(symbol) ?? [];
        list.push(node);
        this.implementors.set(symbol, list);
      }
    }
    for (const member of node.members) {
      if (
        ts.isPropertyDeclaration(member) &&
        member.name.getText() === 'key' &&
        member.initializer &&
        node.getSourceFile().fileName.endsWith('.workflow.ts')
      ) {
        for (const key of this.evaluateStrings(member.initializer)) {
          this.workflows.set(key, node);
        }
      }
    }
  }

  private indexObjectLiteral(node: ts.ObjectLiteralExpression): void {
    // A throw site, or an exception's own `super({ devKey, message, httpStatus })`.
    const devKey = propertyInitializer(node, 'devKey');
    if (devKey && ts.isElementAccessExpression(devKey)) {
      this.indexKeyedTable(devKey);
    }
    if (devKey) {
      const codes = this.evaluateStrings(devKey);
      const status = this.evaluateStatus(
        propertyInitializer(node, 'httpStatus') ??
          propertyInitializer(node, 'statusCode') ??
          propertyInitializer(node, 'status'),
      );
      const message = this.literalMessage(propertyInitializer(node, 'message'));
      for (const code of codes) {
        this.knownCodes.add(code);
        const info = this.siteInfo.get(code) ?? {};
        if (info.status === undefined && status !== undefined) {
          info.status = status;
        }
        if (info.message === undefined && message !== undefined) {
          info.message = message;
        }
        this.siteInfo.set(code, info);
      }
    }

    // An `*ErrorCodeMap` table: `[Code.X]: { message, status }`.
    for (const property of node.properties) {
      if (
        !ts.isPropertyAssignment(property) ||
        !ts.isObjectLiteralExpression(property.initializer)
      ) {
        continue;
      }
      const value = property.initializer;
      const message = this.literalMessage(
        propertyInitializer(value, 'message'),
      );
      const status = this.evaluateStatus(propertyInitializer(value, 'status'));
      if (message === undefined && status === undefined) {
        continue;
      }
      const keys = ts.isComputedPropertyName(property.name)
        ? this.evaluateStrings(property.name.expression)
        : [property.name.getText().replace(/^['"]|['"]$/g, '')];
      for (const key of keys) {
        const info = this.mapInfo.get(key) ?? {};
        if (status !== undefined) info.status = status;
        if (message !== undefined) info.message = message;
        this.mapInfo.set(key, info);
      }
    }
  }

  /**
   * `devKey: RESOURCE_ERROR_CODES[app]`: a table with one devKey per member of an enum. Each of
   * its devKeys is remembered with its key, so a route lists `RES_DOC_1004` only when it reaches
   * code that names `ResourceKind.DOCUMENT`, not the devKey of every core app.
   */
  private indexKeyedTable(lookup: ts.ElementAccessExpression): void {
    const rawTable = this.constantInitializer(lookup.expression);
    const table = rawTable ? this.unwrapExpression(rawTable) : undefined;
    if (!table || !ts.isObjectLiteralExpression(table)) {
      return;
    }
    if (rawTable) this.keyedTables.add(rawTable);
    this.keyedTables.add(table);
    for (const property of table.properties) {
      if (
        !ts.isPropertyAssignment(property) ||
        !ts.isComputedPropertyName(property.name)
      ) {
        continue;
      }
      const key = this.enumKey(property.name.expression);
      if (!key) {
        continue;
      }
      this.keyEnums.add(key.slice(0, key.indexOf('.')));
      for (const code of this.evaluateStrings(property.initializer)) {
        this.keyedCodes.set(code, key);
      }
    }
  }

  /** `<Enum>.<member>` for an enum member access, for example `CoreApp.USER`. */
  private enumKey(expression: ts.Expression): string | undefined {
    if (!ts.isPropertyAccessExpression(expression)) {
      return undefined;
    }
    const member = this.symbolOf(expression.name)?.valueDeclaration;
    if (!member || !ts.isEnumMember(member)) {
      return undefined;
    }
    return `${member.parent.name.text}.${member.name.getText()}`;
  }

  /**
   * Global wiring: `{ provide: APP_GUARD | APP_INTERCEPTOR, useClass | useExisting }`,
   * `useGlobalFilters(new X())`, `useGlobalGuards(app.get(X))` and `consumer.apply(X)`.
   */
  private indexAppWiring(node: ts.CallExpression, method: string): void {
    if (method === 'useGlobalFilters') {
      for (const argument of node.arguments) {
        const cls = this.classOf(this.classExpression(argument));
        if (cls) this.globalFilters.push(cls);
      }
      return;
    }
    if (method === 'useGlobalGuards') {
      for (const argument of node.arguments) {
        const cls = this.classOf(this.classExpression(argument));
        if (cls) this.prefixedRestGuards.push(cls);
      }
      return;
    }
    if (method === 'apply') {
      // `consumer.apply(X).exclude(...).forRoutes(...)`: the names chained after `apply`.
      const chained: string[] = [];
      let current: ts.Node = node;
      while (
        ts.isPropertyAccessExpression(current.parent) &&
        ts.isCallExpression(current.parent.parent)
      ) {
        chained.push(current.parent.name.text);
        current = current.parent.parent;
      }
      if (!chained.includes('forRoutes')) {
        return;
      }
      for (const argument of node.arguments) {
        const cls = this.classOf(argument);
        if (cls) {
          this.middlewares.push({
            cls,
            prefixedRestOnly: chained.includes('exclude'),
          });
        }
      }
    }
  }

  /**
   * The class an argument names: `X`, `new X()` or `app.get(X)`. The `app.get` form is how
   * `configureApp` hands a guard its DI instance.
   */
  private classExpression(argument: ts.Expression): ts.Expression {
    if (ts.isNewExpression(argument)) {
      return argument.expression;
    }
    if (
      ts.isCallExpression(argument) &&
      ts.isPropertyAccessExpression(argument.expression) &&
      argument.expression.name.text === 'get' &&
      argument.arguments.length > 0
    ) {
      return this.classExpression(argument.arguments[0]);
    }
    return argument;
  }

  private indexGlobalProviders(): void {
    for (const file of this.files) {
      this.forEachNode(file, (node) => {
        if (!ts.isObjectLiteralExpression(node)) {
          return;
        }
        const provide = propertyInitializer(node, 'provide');
        if (!provide || !ts.isIdentifier(provide)) {
          return;
        }
        const target =
          propertyInitializer(node, 'useClass') ??
          propertyInitializer(node, 'useExisting');
        const cls = target ? this.classOf(target) : undefined;
        if (!cls) {
          return;
        }
        if (provide.text === 'APP_GUARD') this.globalGuards.push(cls);
        if (provide.text === 'APP_INTERCEPTOR')
          this.globalInterceptors.push(cls);
      });
    }
  }

  // ───────────────────────────── entry points ─────────────────────────────

  private analyzeController(
    cls: ts.ClassDeclaration,
    out: Record<string, RestOperationErrors>,
    used: Set<string>,
  ): void {
    const controllerDecorator = decoratorsOf(cls).find((d) =>
      ['GatewayController', 'Controller'].includes(decoratorName(d)),
    );
    const isGatewayController =
      controllerDecorator !== undefined &&
      decoratorName(controllerDecorator) === 'GatewayController';
    const options = controllerDecorator
      ? decoratorOptions(controllerDecorator)
      : undefined;
    const usePrefix =
      isGatewayController &&
      propertyInitializer(options, 'usePrefix')?.kind !==
        ts.SyntaxKind.FalseKeyword;

    for (const member of cls.members) {
      if (!ts.isMethodDeclaration(member)) {
        continue;
      }
      const route = this.routeOf(member);
      if (!route) {
        continue;
      }
      const entries = this.handlerEntries(cls, member);
      entries.push(...this.globalGuardsFor(cls, member));
      if (usePrefix && !this.isPublicHandler(cls, member)) {
        entries.push(...this.prefixedRestGuards);
      }
      entries.push(...this.globalInterceptors, ...this.globalFilters);
      for (const middleware of this.middlewares) {
        if (!middleware.prefixedRestOnly || usePrefix) {
          entries.push(middleware.cls);
        }
      }
      const codes = this.reach(entries);
      for (const code of this.validationCodes(member)) codes.add(code);
      codes.forEach((code) => used.add(code));

      out[`${cls.name!.text}.${member.name.getText()}`] = {
        method: route.method,
        path: route.path,
        codes: [...codes].sort(),
      };
    }
  }

  private analyzeResolver(
    cls: ts.ClassDeclaration,
    out: Record<string, GraphqlOperationErrors>,
    used: Set<string>,
  ): void {
    const resolveFields = cls.members.filter(
      (member) =>
        ts.isMethodDeclaration(member) &&
        decoratorsOf(member).some((d) =>
          ['ResolveField', 'ResolveReference'].includes(decoratorName(d)),
        ),
    );

    for (const member of cls.members) {
      if (!ts.isMethodDeclaration(member)) {
        continue;
      }
      const operationDecorator = decoratorsOf(member).find((d) =>
        ['Query', 'Mutation'].includes(decoratorName(d)),
      );
      if (!operationDecorator) {
        continue;
      }
      const methodName = member.name.getText();
      const name = this.operationName(operationDecorator) ?? methodName;

      const entries = this.handlerEntries(cls, member);
      entries.push(...resolveFields);
      entries.push(...this.globalGuardsFor(cls, member));
      entries.push(...this.globalInterceptors);
      for (const middleware of this.middlewares) {
        if (!middleware.prefixedRestOnly) entries.push(middleware.cls);
      }
      const codes = this.reach(entries);
      for (const code of this.validationCodes(member)) codes.add(code);
      codes.forEach((code) => used.add(code));

      out[name] = {
        type:
          decoratorName(operationDecorator) === 'Query' ? 'Query' : 'Mutation',
        handler: `${cls.name!.text}.${methodName}`,
        codes: [...codes].sort(),
      };
    }
  }

  /** The handler itself and every decorator on it, on its class and on its parameters. */
  private handlerEntries(
    cls: ts.ClassDeclaration,
    method: ts.MethodDeclaration,
  ): Walkable[] {
    const entries: Walkable[] = [method];
    entries.push(...decoratorsOf(cls), ...decoratorsOf(method));
    for (const parameter of method.parameters) {
      entries.push(...decoratorsOf(parameter));
    }
    return entries;
  }

  /** `APP_GUARD` classes, unless the handler or its class is `@Public()`. */
  private globalGuardsFor(
    cls: ts.ClassDeclaration,
    method: ts.MethodDeclaration,
  ): ts.ClassDeclaration[] {
    return this.isPublicHandler(cls, method) ? [] : this.globalGuards;
  }

  /** True when `@Public()` is on the handler or its class, so a token check never runs. */
  private isPublicHandler(
    cls: ts.ClassDeclaration,
    method: ts.MethodDeclaration,
  ): boolean {
    return [...decoratorsOf(cls), ...decoratorsOf(method)].some(
      (d) => decoratorName(d) === 'Public',
    );
  }

  private routeOf(
    method: ts.MethodDeclaration,
  ): { method: string; path: string } | undefined {
    for (const decorator of decoratorsOf(method)) {
      const name = decoratorName(decorator);
      if (name === 'ApiEndpoint') {
        const options = decoratorOptions(decorator);
        const httpMethod = propertyInitializer(options, 'method');
        const methodValue = httpMethod
          ? this.evaluateStrings(httpMethod)[0]
          : undefined;
        const routePath = propertyInitializer(options, 'path');
        return {
          method: (methodValue ?? 'GET').toUpperCase(),
          path: routePath ? (this.evaluateStrings(routePath)[0] ?? '') : '',
        };
      }
      if (HTTP_METHOD_DECORATORS[name]) {
        const expression = decorator.expression;
        const argument = ts.isCallExpression(expression)
          ? expression.arguments[0]
          : undefined;
        return {
          method: HTTP_METHOD_DECORATORS[name],
          path: argument ? (this.evaluateStrings(argument)[0] ?? '') : '',
        };
      }
    }
    return undefined;
  }

  private operationName(decorator: ts.Decorator): string | undefined {
    const expression = decorator.expression;
    if (!ts.isCallExpression(expression)) {
      return undefined;
    }
    const [first] = expression.arguments;
    if (first && ts.isStringLiteralLike(first)) {
      return first.text;
    }
    const name = propertyInitializer(decoratorOptions(decorator), 'name');
    return name ? this.evaluateStrings(name)[0] : undefined;
  }

  // ───────────────────────────── DTO validation ─────────────────────────────

  /** The devKeys of every validator on the DTOs the handler's parameters are validated against. */
  private validationCodes(method: ts.MethodDeclaration): Set<string> {
    const codes = new Set<string>();
    const seen = new Set<ts.ClassDeclaration>();
    for (const parameter of method.parameters) {
      const validated = decoratorsOf(parameter).some((d) =>
        VALIDATED_PARAM_DECORATORS.has(decoratorName(d)),
      );
      if (!validated) {
        continue;
      }
      const cls = this.classOfType(this.checker.getTypeAtLocation(parameter));
      if (cls) this.collectDtoCodes(cls, codes, seen);
    }
    return codes;
  }

  private collectDtoCodes(
    cls: ts.ClassDeclaration,
    codes: Set<string>,
    seen: Set<ts.ClassDeclaration>,
  ): void {
    if (seen.has(cls)) {
      return;
    }
    seen.add(cls);

    // Base classes, including mapped ones: `extends PartialType(CreateDto)`.
    for (const clause of cls.heritageClauses ?? []) {
      if (clause.token !== ts.SyntaxKind.ExtendsKeyword) continue;
      for (const type of clause.types) {
        const targets = ts.isCallExpression(type.expression)
          ? type.expression.arguments
          : [type.expression];
        for (const target of targets) {
          const base = this.classOf(target);
          if (base) this.collectDtoCodes(base, codes, seen);
        }
      }
    }

    for (const member of cls.members) {
      if (!ts.isPropertyDeclaration(member)) {
        continue;
      }
      const decorators = decoratorsOf(member);
      for (const decorator of decorators) {
        this.directFacts(decorator).codes.forEach((code) => codes.add(code));
      }
      if (!decorators.some((d) => /ValidateNested/.test(decoratorName(d)))) {
        continue;
      }
      const nested = this.classOfType(this.checker.getTypeAtLocation(member));
      if (nested) this.collectDtoCodes(nested, codes, seen);
    }
  }

  /** The project class behind a type, looking through arrays and `| null | undefined`. */
  private classOfType(type: ts.Type): ts.ClassDeclaration | undefined {
    if (type.isUnion()) {
      for (const part of type.types) {
        const cls = this.classOfType(part);
        if (cls) return cls;
      }
      return undefined;
    }
    if (this.checker.isArrayType(type)) {
      const element = type.getNumberIndexType();
      return element ? this.classOfType(element) : undefined;
    }
    const declaration = type
      .getSymbol()
      ?.declarations?.find(ts.isClassDeclaration);
    return declaration && this.isAppNode(declaration) ? declaration : undefined;
  }

  // ───────────────────────────── reachability ─────────────────────────────

  /** Every devKey reachable from the entries. */
  private reach(entries: Walkable[]): Set<string> {
    const codes = new Set<string>();
    const keyedCodes = new Set<string>();
    const keys = new Set<string>();
    const visited = new Set<Walkable>();
    const queue = [...entries];
    while (queue.length > 0) {
      const node = queue.pop()!;
      if (visited.has(node)) continue;
      visited.add(node);
      const facts = this.directFacts(node);
      facts.codes.forEach((code) => codes.add(code));
      facts.keyedCodes.forEach((code) => keyedCodes.add(code));
      facts.keys.forEach((key) => keys.add(key));
      facts.callees.forEach((callee) => {
        if (!visited.has(callee)) queue.push(callee);
      });
    }
    for (const code of keyedCodes) {
      if (keys.has(this.keyedCodes.get(code)!)) codes.add(code);
    }
    return codes;
  }

  /**
   * What a node names directly. A class stands for all of its members (used for steps, guards,
   * pipes and other classes the framework drives); anything else is walked as code.
   */
  private directFacts(node: Walkable): DirectFacts {
    const cached = this.factsCache.get(node);
    if (cached) {
      return cached;
    }
    const facts: DirectFacts = {
      codes: new Set(),
      keyedCodes: new Set(),
      keys: new Set(),
      callees: new Set(),
    };
    this.factsCache.set(node, facts);

    if (ts.isClassDeclaration(node)) {
      for (const member of node.members) {
        if (ts.isPropertyDeclaration(member)) {
          if (member.initializer) facts.callees.add(member.initializer);
        } else if (!ts.isIndexSignatureDeclaration(member)) {
          facts.callees.add(member);
        }
      }
      for (const base of this.baseClasses(node)) facts.callees.add(base);
      return facts;
    }

    const visit = (child: ts.Node): void => {
      if (ts.isTypeNode(child) && !ts.isExpressionWithTypeArguments(child)) {
        return;
      }
      this.collectNodeFacts(child, facts);
      ts.forEachChild(child, visit);
    };
    if (ts.isFunctionLike(node) || ts.isDecorator(node)) {
      ts.forEachChild(node, visit);
    } else {
      visit(node);
    }
    return facts;
  }

  /** Adds a devKey to the facts: to `keyedCodes` when it comes from an enum-keyed table. */
  private addCode(code: string, facts: DirectFacts): void {
    if (this.keyedCodes.has(code)) {
      facts.keyedCodes.add(code);
    } else if (this.knownCodes.has(code)) {
      facts.codes.add(code);
    }
  }

  /**
   * What a constant's initializer names, for code that reads the constant:
   * - key-enum members (`CoreApp.X`), such as the `app` of a core endpoint contract;
   * - devKeys used as values, such as `{ field: 'clientId', devKey: Code.VLD_UBSCR_1037 }` in a
   *   table of checks. A devKey used as a property name is skipped: that is an error-code map
   *   (`[Code.X]: { message, status }`), and reading one row of it must not count every row.
   */
  private dataFacts(initializer: ts.Node): DirectFacts {
    const cached = this.dataFactsCache.get(initializer);
    if (cached) {
      return cached;
    }
    const facts: DirectFacts = {
      codes: new Set(),
      keyedCodes: new Set(),
      keys: new Set(),
      callees: new Set(),
    };
    this.dataFactsCache.set(initializer, facts);
    const visit = (node: ts.Node): void => {
      if (ts.isComputedPropertyName(node)) {
        return;
      }
      const key = this.keyEnumMember(node);
      if (key) facts.keys.add(key);
      if (ts.isStringLiteralLike(node)) {
        this.addCode(node.text, facts);
      } else if (
        ts.isPropertyAccessExpression(node) ||
        ts.isElementAccessExpression(node)
      ) {
        const value = this.enumValue(node);
        if (typeof value === 'string') this.addCode(value, facts);
      }
      ts.forEachChild(node, visit);
    };
    visit(initializer);
    return facts;
  }

  /** `<Enum>.<member>` when the node is an access to a member of a key enum. */
  private keyEnumMember(node: ts.Node): string | undefined {
    if (!ts.isPropertyAccessExpression(node)) {
      return undefined;
    }
    const key = this.enumKey(node);
    return key && this.keyEnums.has(key.slice(0, key.indexOf('.')))
      ? key
      : undefined;
  }

  private collectNodeFacts(node: ts.Node, facts: DirectFacts): void {
    if (ts.isStringLiteralLike(node)) {
      this.addCode(node.text, facts);
      return;
    }

    const key = this.keyEnumMember(node);
    if (key) {
      facts.keys.add(key);
    }

    if (
      ts.isPropertyAccessExpression(node) ||
      ts.isElementAccessExpression(node)
    ) {
      const value = this.enumValue(node);
      if (typeof value === 'string') {
        this.addCode(value, facts);
      }
    }

    if (ts.isPropertyAssignment(node) && node.name.getText() === 'devKey') {
      for (const code of this.evaluateStrings(node.initializer)) {
        this.addCode(code, facts);
      }
    }

    if (ts.isCallExpression(node)) {
      this.collectWorkflowCompile(node, facts);
    }

    if (ts.isNewExpression(node)) {
      const cls = this.classOf(node.expression);
      if (cls) {
        for (const target of this.constructionTargets(cls)) {
          facts.callees.add(target);
        }
      }
    }

    if (ts.isIdentifier(node) || ts.isPrivateIdentifier(node)) {
      const symbol = this.symbolOf(node);
      // A class handed to a decorator (`@UseGuards(BranchAccessGuard)`) is driven by Nest.
      if (ts.findAncestor(node, ts.isDecorator)) {
        const cls = symbol?.declarations?.find(ts.isClassDeclaration);
        if (cls && this.isAppNode(cls)) facts.callees.add(cls);
      }
      for (const declaration of symbol?.declarations ?? []) {
        for (const target of this.targetsOf(declaration)) {
          facts.callees.add(target);
        }
        const initializer = this.dataInitializer(declaration);
        if (initializer) {
          const data = this.dataFacts(initializer);
          data.keys.forEach((dataKey) => facts.keys.add(dataKey));
          data.codes.forEach((code) => facts.codes.add(code));
          data.keyedCodes.forEach((code) => facts.keyedCodes.add(code));
        }
      }
    }
  }

  /** `compiler.compile('<key>')`: the workflow class and every step it is built from. */
  private collectWorkflowCompile(
    node: ts.CallExpression,
    facts: DirectFacts,
  ): void {
    if (
      !ts.isPropertyAccessExpression(node.expression) ||
      node.expression.name.text !== 'compile' ||
      node.arguments.length === 0
    ) {
      return;
    }
    const owner = this.checker
      .getTypeAtLocation(node.expression.expression)
      .getSymbol()?.name;
    if (owner !== 'WorkflowCompiler') {
      return;
    }
    for (const key of this.evaluateStrings(node.arguments[0])) {
      const workflow = this.workflows.get(key);
      if (!workflow) continue;
      facts.callees.add(workflow);
      const constructor = workflow.members.find(ts.isConstructorDeclaration);
      for (const parameter of constructor?.parameters ?? []) {
        const step = this.classOfType(
          this.checker.getTypeAtLocation(parameter),
        );
        if (step) facts.callees.add(step);
      }
    }
  }

  /** Constructors up the chain, and the framework hooks of the built class. */
  private constructionTargets(cls: ts.ClassDeclaration): Walkable[] {
    const targets: Walkable[] = [];
    for (const current of [cls, ...this.allBaseClasses(cls)]) {
      for (const member of current.members) {
        if (ts.isConstructorDeclaration(member)) {
          targets.push(member);
        } else if (
          ts.isMethodDeclaration(member) &&
          ts.isIdentifier(member.name) &&
          FRAMEWORK_HOOKS.has(member.name.text)
        ) {
          targets.push(member);
        }
      }
    }
    return targets;
  }

  /**
   * The code a reference to a declaration hands control to. A concrete function or method is
   * itself; an interface or abstract method is every implementation of it; an arrow function
   * stored in a property or a constant is that arrow function.
   */
  private targetsOf(declaration: ts.Declaration): Walkable[] {
    if (!this.isAppNode(declaration)) {
      return [];
    }
    if (
      ts.isFunctionDeclaration(declaration) ||
      ts.isConstructorDeclaration(declaration) ||
      ts.isGetAccessorDeclaration(declaration) ||
      ts.isSetAccessorDeclaration(declaration)
    ) {
      return declaration.body ? [declaration] : [];
    }
    if (
      (ts.isPropertyDeclaration(declaration) ||
        ts.isVariableDeclaration(declaration) ||
        ts.isPropertyAssignment(declaration)) &&
      declaration.initializer &&
      (ts.isArrowFunction(declaration.initializer) ||
        ts.isFunctionExpression(declaration.initializer))
    ) {
      return [declaration.initializer];
    }
    if (
      ts.isMethodDeclaration(declaration) ||
      ts.isMethodSignature(declaration)
    ) {
      const targets: Walkable[] =
        ts.isMethodDeclaration(declaration) && declaration.body
          ? [declaration]
          : [];
      const owner = declaration.parent;
      if (
        (ts.isClassDeclaration(owner) || ts.isInterfaceDeclaration(owner)) &&
        ts.isIdentifier(declaration.name) &&
        owner.name
      ) {
        const symbol = this.symbolOf(owner.name);
        if (symbol) {
          targets.push(
            ...this.implementationsOf(symbol, declaration.name.text),
          );
        }
      }
      return targets;
    }
    if (ts.isPropertySignature(declaration)) {
      const owner = declaration.parent;
      if (
        ts.isInterfaceDeclaration(owner) &&
        ts.isIdentifier(declaration.name)
      ) {
        const symbol = this.symbolOf(owner.name);
        if (symbol) {
          return this.implementationsOf(symbol, declaration.name.text);
        }
      }
    }
    return [];
  }

  /** The initializer of a constant or object property that holds data rather than a function. */
  private dataInitializer(
    declaration: ts.Declaration,
  ): ts.Expression | undefined {
    if (
      !this.isAppNode(declaration) ||
      !(
        ts.isVariableDeclaration(declaration) ||
        ts.isPropertyAssignment(declaration)
      ) ||
      !declaration.initializer ||
      this.keyedTables.has(declaration.initializer) ||
      ts.isArrowFunction(declaration.initializer) ||
      ts.isFunctionExpression(declaration.initializer)
    ) {
      return undefined;
    }
    return declaration.initializer;
  }

  /** The member `name` of every class below `owner` (implementing or extending it). */
  private implementationsOf(owner: ts.Symbol, name: string): Walkable[] {
    if (GENERIC_DISPATCH_TYPES.has(owner.name)) {
      return [];
    }
    const targets: Walkable[] = [];
    const seen = new Set<ts.Symbol>();
    const queue = [owner];
    while (queue.length > 0) {
      const symbol = queue.pop()!;
      if (seen.has(symbol)) continue;
      seen.add(symbol);
      for (const cls of this.implementors.get(symbol) ?? []) {
        for (const member of cls.members) {
          if (
            member.name &&
            ts.isIdentifier(member.name) &&
            member.name.text === name
          ) {
            if (ts.isMethodDeclaration(member) && member.body) {
              targets.push(member);
            } else if (ts.isPropertyDeclaration(member) && member.initializer) {
              targets.push(member.initializer);
            }
          }
        }
        const clsSymbol = cls.name ? this.symbolOf(cls.name) : undefined;
        if (clsSymbol) queue.push(clsSymbol);
      }
    }
    return targets;
  }

  /** The direct project base class of a class, if any. */
  private baseClasses(cls: ts.ClassDeclaration): ts.ClassDeclaration[] {
    const bases: ts.ClassDeclaration[] = [];
    for (const clause of cls.heritageClauses ?? []) {
      if (clause.token !== ts.SyntaxKind.ExtendsKeyword) continue;
      for (const type of clause.types) {
        const base = this.classOf(type.expression);
        if (base) bases.push(base);
      }
    }
    return bases;
  }

  private allBaseClasses(cls: ts.ClassDeclaration): ts.ClassDeclaration[] {
    const result: ts.ClassDeclaration[] = [];
    const queue = this.baseClasses(cls);
    while (queue.length > 0) {
      const base = queue.shift()!;
      if (result.includes(base)) continue;
      result.push(base);
      queue.push(...this.baseClasses(base));
    }
    return result;
  }

  // ───────────────────────────── evaluation ─────────────────────────────

  /**
   * Every string an expression can evaluate to, as far as the source shows: literals, enum
   * members, constants, every value of a constant table read with `[key]`, both sides of `?:`,
   * `??` and `||`.
   */
  private evaluateStrings(expression: ts.Expression, depth = 0): string[] {
    if (depth > 8) {
      return [];
    }
    const next = (inner: ts.Expression) =>
      this.evaluateStrings(inner, depth + 1);

    if (ts.isStringLiteralLike(expression)) {
      return [expression.text];
    }
    if (
      ts.isParenthesizedExpression(expression) ||
      ts.isAsExpression(expression) ||
      ts.isNonNullExpression(expression) ||
      ts.isSatisfiesExpression(expression)
    ) {
      return next(expression.expression);
    }
    if (ts.isConditionalExpression(expression)) {
      return [...next(expression.whenTrue), ...next(expression.whenFalse)];
    }
    if (
      ts.isBinaryExpression(expression) &&
      [ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken].includes(
        expression.operatorToken.kind,
      )
    ) {
      return [...next(expression.left), ...next(expression.right)];
    }
    if (
      ts.isPropertyAccessExpression(expression) ||
      ts.isElementAccessExpression(expression)
    ) {
      const constant = this.enumValue(expression);
      if (typeof constant === 'string') {
        return [constant];
      }
    }
    if (ts.isElementAccessExpression(expression)) {
      const rawTable = this.constantInitializer(expression.expression);
      const table = rawTable ? this.unwrapExpression(rawTable) : undefined;
      if (table && ts.isObjectLiteralExpression(table)) {
        return table.properties.flatMap((property) =>
          ts.isPropertyAssignment(property) ? next(property.initializer) : [],
        );
      }
      return [];
    }
    const initializer = this.constantInitializer(expression);
    return initializer ? next(initializer) : [];
  }

  /** The initializer of the `const`, readonly property or object property an expression names. */
  private constantInitializer(
    expression: ts.Expression,
  ): ts.Expression | undefined {
    if (
      !ts.isIdentifier(expression) &&
      !ts.isPropertyAccessExpression(expression)
    ) {
      return undefined;
    }
    const symbol = this.symbolOf(
      ts.isPropertyAccessExpression(expression) ? expression.name : expression,
    );
    for (const declaration of symbol?.declarations ?? []) {
      if (
        ts.isVariableDeclaration(declaration) &&
        declaration.initializer &&
        ts.getCombinedNodeFlags(declaration) & ts.NodeFlags.Const
      ) {
        return declaration.initializer;
      }
      if (
        (ts.isPropertyDeclaration(declaration) ||
          ts.isPropertyAssignment(declaration)) &&
        declaration.initializer
      ) {
        return declaration.initializer;
      }
    }
    return undefined;
  }

  /** Unwraps `as`, `satisfies`, non-null `!`, and parenthesized expressions. */
  private unwrapExpression(expression: ts.Expression): ts.Expression {
    let current = expression;
    while (
      ts.isParenthesizedExpression(current) ||
      ts.isAsExpression(current) ||
      ts.isNonNullExpression(current) ||
      ts.isSatisfiesExpression(current)
    ) {
      current = current.expression;
    }
    return current;
  }

  /** The numeric value of `HttpStatus.X` or a number literal. */
  private evaluateStatus(
    expression: ts.Expression | undefined,
  ): number | undefined {
    if (!expression) {
      return undefined;
    }
    const unwrapped = this.unwrapExpression(expression);
    if (ts.isNumericLiteral(unwrapped)) {
      return Number(unwrapped.text);
    }
    if (
      ts.isPropertyAccessExpression(unwrapped) ||
      ts.isElementAccessExpression(unwrapped)
    ) {
      const value = this.enumValue(unwrapped);
      return typeof value === 'number' ? value : undefined;
    }
    return undefined;
  }

  /** A message that is a plain string (no interpolation), or a constant holding one. */
  private literalMessage(
    expression: ts.Expression | undefined,
  ): string | undefined {
    if (!expression) {
      return undefined;
    }
    if (ts.isStringLiteralLike(expression)) {
      return expression.text;
    }
    if (
      ts.isIdentifier(expression) ||
      ts.isPropertyAccessExpression(expression)
    ) {
      const initializer = this.constantInitializer(expression);
      if (initializer && ts.isStringLiteralLike(initializer)) {
        return initializer.text;
      }
    }
    return undefined;
  }

  /**
   * Status and message of a devKey. Status: the error-code map, then the throw site, then the
   * catalog, then 400 for a validation key. Message: the throw site (it overrides the map at run
   * time), then the map, then the catalog.
   */
  private describeCode(code: string): OperationErrorCode {
    const site = this.siteInfo.get(code) ?? {};
    const map = this.mapInfo.get(code) ?? {};
    const catalog = this.catalogInfo.get(code) ?? {};
    const status =
      map.status ??
      site.status ??
      catalog.status ??
      (/(^|_)VLD_/.test(code) ? 400 : null);
    const message = (
      site.message ??
      map.message ??
      catalog.message ??
      ''
    ).trim();
    return { status, message };
  }

  // ───────────────────────────── helpers ─────────────────────────────

  /**
   * The value of an enum member access such as `HttpStatus.NOT_FOUND` or `Code['X']`. The
   * checker's own `getConstantValue` only answers for a node it has already checked, so the
   * member is resolved through its symbol instead.
   */
  private enumValue(
    node: ts.PropertyAccessExpression | ts.ElementAccessExpression,
  ): string | number | undefined {
    const symbol = this.symbolOf(
      ts.isPropertyAccessExpression(node) ? node.name : node.argumentExpression,
    );
    const member = symbol?.valueDeclaration;
    return member && ts.isEnumMember(member)
      ? this.checker.getConstantValue(member)
      : undefined;
  }

  private symbolOf(node: ts.Node): ts.Symbol | undefined {
    const symbol = this.checker.getSymbolAtLocation(node);
    if (symbol && symbol.flags & ts.SymbolFlags.Alias) {
      return this.checker.getAliasedSymbol(symbol);
    }
    return symbol;
  }

  private classOf(expression: ts.Expression): ts.ClassDeclaration | undefined {
    const declaration = this.symbolOf(expression)?.declarations?.find(
      ts.isClassDeclaration,
    );
    return declaration && this.isAppNode(declaration) ? declaration : undefined;
  }

  private isAppNode(node: ts.Node): boolean {
    return isAppSourceFile(node.getSourceFile().fileName, this.srcRoot);
  }

  private forEachNode(root: ts.Node, callback: (node: ts.Node) => void): void {
    const visit = (node: ts.Node): void => {
      callback(node);
      ts.forEachChild(node, visit);
    };
    visit(root);
  }
}

/** A copy of a record with its keys in sorted order, so the JSON file diffs cleanly. */
function sortRecord<T>(record: Record<string, T>): Record<string, T> {
  const sorted: Record<string, T> = {};
  for (const key of Object.keys(record).sort()) {
    sorted[key] = record[key];
  }
  return sorted;
}

/**
 * Builds the program and runs the analyzer: the one call the CLI and the guard spec need.
 *
 * @param projectRoot - The repository root. Defaults to this repository.
 * @returns The document for `src/error-code-operations.json`.
 *
 * @example
 * const docs = analyzeOperationErrors();
 * docs.graphql.gateway_createAccessRule.codes; // ['RULE_1001', ...]
 */
export function analyzeOperationErrors(
  projectRoot: string = PROJECT_ROOT,
): OperationErrorDocs {
  return new OperationErrorAnalyzer(
    createGatewayProgram(projectRoot),
    projectRoot,
  ).analyze();
}
