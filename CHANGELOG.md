# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
