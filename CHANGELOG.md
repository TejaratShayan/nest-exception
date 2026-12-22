# Changelog

## 0.1.4

### Bug fixes and test hardening

- Preserve `devKey` in `context` across all 35 `*Fa` class-validator decorators and `IsSlugAdapter` when custom `options.context` is supplied.
- Prevent whitespace bypass and non-string/symbol `defaultMessage` crashes in Iranian national code/ID validators, and support 10- and 11-digit IDs in `FieldValidatorService` (`IS_NATIONAL_ID`).
- Reject calendar rollover dates (e.g. `2024-02-31`, `2023-02-29`) in `IsDateCustomFa` and `FieldValidatorService`, and fix `faMessage` `$`-token replacement and `LengthFa` without `max`.
- Harden `FieldValidatorService` (`Infinity`, null-prototype objects, regex patterns, length bounds) and `BaseException` (empty `traceId`, unknown `HttpStatus`, null error-code group validation).
- Fix `findDuplicateDevKeys` multi-key lines, comment stripping, and `.d.ts` exclusion; harden error-docs loader, GraphQL/Swagger error docs, doc generator, and TypeScript analyzer (Windows path casing, `as const`/`satisfies` tables, empty status handling).
- Expanded automated test suite from 266 to 313 tests.

## 0.1.3

- Link the full GitHub Wiki, API reference, architecture and implementation scenarios from the npm README.
- Documentation-only release; runtime code unchanged. The Wiki reference signatures describe the preceding runtime-identical version.

## 0.1.2

### Documentation and packaging

- Complete npm README with installation, configuration, integration examples, API behavior, troubleshooting and known limitations.
- Added package discovery metadata, changelog and contribution guidance.
- Added links to the combined NestJS integration guide. No runtime source changes.

## 0.1.1

- Initial supported public npm release with MIT license.
- Generic example and test-fixture cleanup; GitHub CI and release preparation.

The 0.0.0-stage version is an npm staging placeholder, not a functional release.
