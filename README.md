# Nest Infra Exception

[![npm](https://img.shields.io/npm/v/@nest-infra/exception)](https://www.npmjs.com/package/@nest-infra/exception) [![CI](https://github.com/TejaratShayan/nest-exception/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/TejaratShayan/nest-exception/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-MIT-blue)](https://github.com/TejaratShayan/nest-exception/blob/main/LICENSE)

Reusable NestJS HTTP exceptions, stable error codes, DTO and runtime validation, and REST/GraphQL error documentation.

**Version documented:** 0.1.3. [All packages and integration guide](https://github.com/TejaratShayan/nest-workflow/blob/main/docs/integration.md).


## Documentation

- [Complete Wiki](https://github.com/TejaratShayan/nest-exception/wiki)
- [Public API reference](https://github.com/TejaratShayan/nest-exception/wiki/API-Index)
- [Architecture and internals](https://github.com/TejaratShayan/nest-exception/wiki/Deep-Dive)
- [Implementation scenarios](https://github.com/TejaratShayan/nest-exception/wiki/Implementation-Scenarios)

## Contents

- [1. Installation and requirements](#1-installation-and-requirements)
- [2. Define stable application errors](#2-define-stable-application-errors)
- [3. DTO validation](#3-dto-validation)
- [4. Runtime validation](#4-runtime-validation)
- [5. Trace correlation and duplicate logging](#5-trace-correlation-and-duplicate-logging)
- [6. Error catalog, Swagger and GraphQL](#6-error-catalog-swagger-and-graphql)
- [7. Troubleshooting and verification](#7-troubleshooting-and-verification)
- [8. Source development](#8-source-development)

## 1. Installation and requirements

```bash
npm install @nest-infra/exception@0.1.3
```

Use Node.js >=24.21.0 <25, NestJS 11 or 12, reflect-metadata 0.2 and RxJS 7.8. The package includes class-validator 0.15.1, GraphQL 16 and TypeScript 6. Swagger is an optional peer; install a version compatible with your NestJS major if you use Swagger helpers. Keep experimentalDecorators and emitDecoratorMetadata enabled in a NestJS TypeScript app. No database or Redis is required.

## 2. Define stable application errors

```ts
// document.errors.ts
import { HttpStatus } from '@nestjs/common';
import {
  ErrorCodeMap, assertUniqueErrorCodeDefinitions, NestInfraBaseException,
} from '@nest-infra/exception';

export enum DocumentErrorCode {
  DOC_1001 = 'DOC_1001',
  DOC_1002 = 'DOC_1002',
}

export const documentErrors: ErrorCodeMap<DocumentErrorCode> = {
  [DocumentErrorCode.DOC_1001]: {
    status: HttpStatus.NOT_FOUND, message: 'Document not found',
  },
  [DocumentErrorCode.DOC_1002]: {
    status: HttpStatus.CONFLICT, message: 'Document already exists',
  },
};

export function documentException(key: DocumentErrorCode) {
  const definition = documentErrors[key];
  return new NestInfraBaseException({
    devKey: key,
    httpStatus: definition.status,
    message: definition.message,
  });
}

assertUniqueErrorCodeDefinitions({ DocumentErrorCode });
```

Use the helper in your own application service (not in a controller-only error handler):

```ts
// documents.service.ts -- application fragment
const document = await repository.findById(id);
if (!document) throw documentException(DocumentErrorCode.DOC_1001);
return document;
```

Assign a unique string to each error meaning. Keep mappings typed and complete; do not reuse an error code for unrelated failures. Existing clients can depend on devKey without parsing message text. Call assertUniqueErrorCodeDefinitions once with every application's enum group at startup; the assertion above is a small example, not global discovery.

### Response contract

NestInfraBaseException extends Nest HttpException. The default HTTP exception filter serializes its object response (a custom filter can change it).

```json
{
  "statusCode": 404,
  "httpStatus": "NOT_FOUND",
  "message": "Document not found",
  "devKey": "DOC_1001",
  "traceId": "example-request-id"
}
```

Options: message, httpStatus, devKey are required; data is exposed as details; propertyKey and traceId are optional. Never place passwords, tokens, raw stack traces, SQL or personal information in details. An explicit traceId wins over the configured resolver, then a random UUID is generated. The package does not install a global filter or a universal success response envelope. GraphQL transport errors need application-specific formatting.

## 3. DTO validation

```ts
import { IsStringFa, IsNotEmptyFa, NestInfraValidationException }
  from '@nest-infra/exception';
import { ValidationPipe } from '@nestjs/common';

export class CreateDocumentDto {
  @IsNotEmptyFa({ fieldName: 'عنوان', devKey: 'VLD_DOC_1001' })
  @IsStringFa({ fieldName: 'عنوان', devKey: 'VLD_DOC_1002' })
  title!: string;
}

export const documentValidationPipe = new ValidationPipe({
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
  exceptionFactory(errors) {
    // Recursively find the first concrete error, including nested DTOs.
    const queue = [...errors];
    while (queue.length) {
      const error = queue.shift()!;
      const entries = Object.entries(error.constraints ?? {});
      if (entries.length) {
        const [constraint, message] = entries[0];
        return new NestInfraValidationException({
          message,
          devKey: error.contexts?.[constraint]?.devKey ?? 'VLD_COMMON_1001',
          propertyKey: error.property,
        });
      }
      queue.push(...(error.children ?? []));
    }
    return new NestInfraValidationException({
      message: 'Invalid input', devKey: 'VLD_COMMON_1001', propertyKey: 'input',
    });
  },
});
```

Register the pipe with app.useGlobalPipes(documentValidationPipe), or use it on a specific controller/resolver. This exception factory is consumer code: it deliberately emits the first validation failure; design an aggregate format if required. Register the fallback devKey in your catalog. Add class-transformer in the consumer if not already installed. GraphQL and REST can use different validation/formatting policies.

Decorators cover strings, numbers, arrays, booleans, enum/in/not-in, lengths, regex, dates, email, UUID, URL, slug, Iranian mobile and national identifiers. They use class-validator contexts for devKey. Check each exported decorator signature for option names (e.g. minimum numeric value versus minimum length). Format and checksum validation does not establish a person's identity.

## 4. Runtime validation

For metadata-driven DTOs, import ValidationModule and inject RuntimeValidatorBuilder. Apply decorators during schema/class construction, not repeatedly on each request.

```ts
import { Injectable, Module } from '@nestjs/common';
import { validate } from 'class-validator';
import {
  ValidationModule, RuntimeValidatorBuilder, ValidatorType,
} from '@nest-infra/exception';

class DynamicDocument { title!: string; }

@Injectable()
class DynamicValidation {
  constructor(private readonly builder: RuntimeValidatorBuilder) {
    this.builder.apply(DynamicDocument.prototype, 'title', [
      { type: ValidatorType.IS_STRING, options: {} },
      { type: ValidatorType.MIN_LENGTH, options: { min: 3 },
        context: { devKey: 'VLD_DYNAMIC_1002' } },
    ], { fieldName: 'عنوان', devKey: 'VLD_DYNAMIC_1001' });
  }

  validateTitle(title: string) {
    return validate(Object.assign(new DynamicDocument(), { title }));
  }
}

@Module({ imports: [ValidationModule], providers: [DynamicValidation] })
export class DynamicValidationModule {}
```

ValidatorRegistry resolves registered adapters; RuntimeValidatorBuilder merges the field context with per-rule overrides. Common options: empty object for IS_STRING/IS_EMAIL/IS_UUID, min/max for lengths and array sizes, minValue/maxValue for numeric bounds, pattern (RegExp) for MATCHES, enumObj for IS_ENUM, values for IS_IN/IS_NOT_IN, isRequired for IS_DATE_CUSTOM. Use a distinct per-rule devKey where the error meanings differ.

FieldValidatorService.validate(value, validatorType, options?) returns { valid, defaultMessage }. **It implements only a subset and currently returns valid for unhandled types.** IS_NATIONAL_ID in this service follows the personal national-code check rather than the full decorator implementation. Do not rely on this service as an exhaustive authorization or validation boundary; prefer the registered adapters and class-validator.

## 5. Trace correlation and duplicate logging

```ts
import { configureExceptionTraceIdResolver } from '@nest-infra/exception';
import { currentRequestContext } from '@nest-infra/logger';

configureExceptionTraceIdResolver(() => currentRequestContext()?.correlationId);
```

Run this once at startup if using Logger. Without Logger, provide the application's own request-context lookup. The package exports error-logged marker helpers for coordinating duplicate-error suppression; the application must choose which layer logs and which translates the exception. It does not automatically transmit errors to a sink.

## 6. Error catalog, Swagger and GraphQL

Generate the operation-level catalog from the consuming project:

```bash
npx nest-check-devkeys src
npx nest-error-docs
npx nest-error-docs --check
```

The first command is a line-based duplicate devKey usage guard; it excludes test files and cannot resolve aliases, literals, dynamic expressions or multiline properties. Combine it with runtime enum uniqueness checks. Do not treat this scanner as a general static analyzer.

The operation analyzer produces src/error-code-operations.json with codes, rest and graphql maps. Run from the consumer root; it follows the source discovery conventions in [operation-errors.analyzer.ts](https://github.com/TejaratShayan/nest-exception/blob/main/src/error-docs/analyzer/operation-errors.analyzer.ts). Validate generated output against actual routes and throw sites before using it as a contract. The --check mode detects drift and exits nonzero without rewriting the file.

Use the exports in [error-docs](https://github.com/TejaratShayan/nest-exception/tree/main/src/error-docs/) to load the catalog, format operation error tables, build Swagger response examples and attach GraphQL error documentation in the consumer. Supply explicit file paths when loading a catalog from a packaged app. The package does not auto-refresh a running schema, register Swagger, or guarantee every dynamic throw is discovered.

```ts
import { resolve } from 'node:path';
import {
  loadOperationErrorDocs, applyOperationErrorDocsToSchema,
  applyOperationErrorDocsToSwagger, configureErrorDocsServiceName,
} from '@nest-infra/exception';

const docs = loadOperationErrorDocs([
  resolve(process.cwd(), 'src/error-code-operations.json'),
  resolve(process.cwd(), 'dist/error-code-operations.json'),
]);
configureErrorDocsServiceName('documents-api');
// In your existing GraphQL options:
// transformSchema: schema => applyOperationErrorDocsToSchema(schema, docs)
// After SwaggerModule.createDocument:
// applyOperationErrorDocsToSwagger(document, docs)
```

**Important:** Swagger helpers in this version document a legacy wrapped error envelope (GatewayErrorResponse), not the raw NestInfraBaseException response shown above. Only use them as-is if your consumer filter implements that envelope; otherwise adapt the generated responses. GraphQL formatting depends on the host driver and exception policy. A missing catalog is handled as an empty catalog; make missing/stale documentation a CI failure.

## 7. Troubleshooting and verification

| Symptom | Action |
|---|---|
| Generic Bad Request | Register a validation pipe with a consumer exception factory. |
| Missing trace ID correlation | Set the resolver once and confirm request context exists. |
| Duplicate devKey | Fix conflicting enum values or explicit throw sites, then regenerate docs. |
| Stale Swagger/GraphQL error catalog | Regenerate, review and run --check in CI. |
| Empty package files | Install version 0.1.3, not the initial staging placeholder. |

266 package tests passed for this release. Review your own DTO, REST filter and GraphQL exception behavior with real requests; consumer-specific analyzer parity is not guaranteed.

## 8. Source development

```bash
npm ci --legacy-peer-deps --ignore-scripts
npm run type-check
npm test
npm run build
npm pack
```

CI checks locked dependencies, tests, build and package artifacts. Publication is a separate workflow (publish.yml) using npm Trusted Publishing when configured. See [LICENSE](https://github.com/TejaratShayan/nest-exception/blob/main/LICENSE) (MIT). Issues: [GitHub](https://github.com/TejaratShayan/nest-exception/issues).

## Project resources

- [Runnable integration smoke example](https://github.com/TejaratShayan/nest-workflow/blob/main/examples/consumer-smoke.cjs)

- [Changelog](https://github.com/TejaratShayan/nest-exception/blob/main/CHANGELOG.md)
- [Contributing](https://github.com/TejaratShayan/nest-exception/blob/main/CONTRIBUTING.md)
- [Report an issue](https://github.com/TejaratShayan/nest-exception/issues) (include versions and a minimal reproduction; never include private credentials or data).
- [MIT license](https://github.com/TejaratShayan/nest-exception/blob/main/LICENSE)

The published package has a compiled JavaScript entry point and TypeScript declarations. See the version-specific npm page for exact contents. Documentation releases do not change runtime behavior. The historical 0.0.0-stage placeholder is not a supported release.
