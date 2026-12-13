# Nest Infra Exception

Shared NestJS exception package for reusable applications.

## Error codes

```ts
import { HttpStatus } from '@nestjs/common';
import { NestInfraBaseException, ErrorCodeMap, assertUniqueErrorCodeDefinitions } from '@nest-infra/exception';

export enum PaymentErrorCode {
  PAY_1001 = 'PAY_1001',
}
export const PaymentErrorCodeMap: ErrorCodeMap<PaymentErrorCode> = {
  [PaymentErrorCode.PAY_1001]: { message: 'Payment not found', status: HttpStatus.NOT_FOUND },
};

assertUniqueErrorCodeDefinitions({ PaymentErrorCode });

throw new NestInfraBaseException({
  devKey: PaymentErrorCode.PAY_1001,
  message: PaymentErrorCodeMap[PaymentErrorCode.PAY_1001].message,
  httpStatus: PaymentErrorCodeMap[PaymentErrorCode.PAY_1001].status,
});
```

## Trace ID

Configure once at startup with the consumer's own request context:
```ts
configureExceptionTraceIdResolver(() => currentRequestContext()?.correlationId);
```
Explicit traceId wins, followed by the request trace ID, then a random UUID for background work. Response shape is documented above.

## DevKey guard

```sh
npx nest-check-devkeys src
```

Exit 1 on duplicates or unreadable source. The source scanner enforces one explicit `devKey: Enum.Member` per site, excludes test files and ignores forwarding via `args.devKey`. It is a line-based scanner: it does not resolve aliases, dynamic expressions, literal strings, or multiline property values. Use `assertUniqueErrorCodeDefinitions({ PaymentErrorCode, OtherErrorCode })` for actual enum value uniqueness across all registered groups. This does not replace the source usage check. Run both in CI or application startup as appropriate.

## Development

```sh
npm ci
npm run build
npm test
npm pack
```

Local private package. No registry publication yet.

## Validation and error documentation

The package now exports ValidationModule, runtime validator builder, registry, field validator, Persian class-validator decorators, error catalog generation, GraphQL and Swagger error docs, and the operation error analyzer. Use nest-error-docs from the consumer project root to generate operation error docs. Configure the Swagger example service name with configureErrorDocsServiceName. The analyzer still follows the documented conventions, so verify against each consumer before adopting. Application-specific exception filter, response envelope, boot refresh and operation analyzer parity are not migrated/verified yet.


## Distribution status

This package is prepared for private source hosting. Registry publication and an open-source license require separate approval. The package scope is provisional.


## Continuous integration

GitHub Actions runs on pushes to main, pull requests targeting main, and manual dispatch. The workflow installs locked dependencies, type-checks, tests, builds and uploads the npm tarball as a seven-day artifact. It does not publish to any registry.


## License and releases

MIT (c) TejaratShayan. The npm package is configured for public publication. See [LICENSE](LICENSE).

Publishing uses the publish.yml GitHub Actions workflow and npm Trusted Publishing (OIDC). Set up the npm organization and authorize this exact repository and workflow before publishing. If the registry requires initial interactive publication, build and test the package and publish it from an authorized npm account first. No npm write token is stored in this repository. Releases must use a tag matching the package version; the workflow may also be run manually from main. Do not republish an existing npm version.
