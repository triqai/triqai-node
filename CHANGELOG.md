# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.2] - 2026-03-30

### Changed

- Synced SDK types with the latest Triqai API schema from `openapi-public.yaml`.
- Removed `TransactionChannel` from exported SDK types after API removal of `data.transaction.channel`.
- Updated transaction test fixtures to reflect the current enrichment response structure.

### Notes

- Confidence reason tags remain typed as `string[]` and support newly introduced reasons (for example `venue_or_attraction`, `merchant_location_crosscheck_corrected`, `merchant_location_crosscheck_recovered`, `merchant_location_mismatch`, and `geo_mismatch`).

## [0.1.1] - 2026-03-22

### Fixed

- Normalized request paths so methods now handle both `"/v1/..."` and `"v1/..."` input forms.
- Improved `Retry-After` parsing to support both integer seconds and HTTP-date formats.
- Avoided misclassifying non-network `TypeError`s as `ConnectionError` during request handling.

### Tests

- Added coverage for path normalization behavior.
- Added coverage for `Retry-After` date parsing on both successful responses and 503 errors.
- Added coverage to ensure hook-thrown `TypeError`s propagate correctly.

## [0.1.0] - 2026-03-21

### Added

- Initial release of the Triqai Node.js SDK
- Full coverage of the Triqai Transaction Enrichment API v1.1.9
- `transactions.enrich()` with idempotency key and force-bypass support
- `transactions.list()` with pagination and auto-pagination via async iterators
- `transactions.get()` and `transactions.delete()`
- `categories.list()` for the full category taxonomy
- `merchants.get()`, `locations.get()`, `intermediaries.get()` for entity lookups
- `issueReports.create()`, `issueReports.list()`, `issueReports.get()` for enrichment feedback
- Typed error hierarchy: `AuthenticationError`, `ValidationError`, `RateLimitError`, etc.
- Automatic retries with exponential backoff on 429, 500, 503
- `Retry-After` header support
- Rate limit header parsing on all responses
- `onRequest` / `onResponse` debug hooks
- ESM + CJS dual output
- OpenAPI-driven type generation pipeline
- Zero runtime dependencies (native `fetch`)
