# Contributing to Sovereign

Thank you for your interest in contributing to Sovereign.

## Local Setup

Requires Node.js >= 20 for the full test suite (the shipped CLI itself supports Node.js >= 18).

```bash
npm ci
```

## Running Tests and Checks

```bash
npm test                  # Run smoke, determinism, playability, and fuzz suites
npm run test:fuzz         # Run deterministic fast-check property-based fuzzing
npm run test:determinism  # Run seed-determinism regression checks
npm run test:playability  # Run live-DOM playability gates
npm run verify            # Full verification script (requires bash)
```

If you modify project structure or boundaries, regenerate the Atlas map and verify:

```bash
npx --yes @dogfood-lab/atlas@1.28.0 check
```

## Contribution Guidelines

1. **Preserve determinism.** Same seed and same decisions must produce byte-identical ledgers (`mulberry32`). Avoid non-deterministic APIs (`Math.random`, `Date.now`, locale-dependent sorting) in simulation or reducer paths.
2. **Keep it local and network-free.** Sovereign makes no network requests, runs no telemetry, and stores state only in browser `localStorage` or user-exported JSON files.
3. **Add tests for behavior changes.** Bug fixes and parser/validation changes should include regression or property-based fuzz checks.
4. **Pull requests.** Fork or branch from `main`, keep changes focused, and ensure `npm test` and `npm audit --audit-level=high` pass cleanly.

## Security

Please do not report security vulnerabilities in public issues. See [SECURITY.md](./SECURITY.md) or submit a private report via https://github.com/mcp-tool-shop-org/sovereign/security/advisories/new.
