# Migration Risk Assessment

| Risk | Severity | Why it matters | Required mitigation |
|---|---|---|---|
| Auth/Signal state incompatibility | Critical | Existing sessions may fail to decrypt or could be overwritten | Fixture-based compatibility tests, backup/rollback, never test with the only live session |
| Noise/Signal implementation drift | Critical | Connection or cryptographic correctness/security can fail | Use upstream v7.2.3 implementations; do not carry forward custom crypto internals without proof |
| Protocol/protobuf mismatch | Critical | Wrong message schemas can cause silent message loss or connection failure | Adopt protococktail assets from matching upstream release |
| Media URL/download security regressions | High | Unsafe host/redirect handling can expose SSRF or untrusted media | Preserve upstream host validation, redirect restrictions and MAC checks |
| ESM vs CommonJS breakage | High | Existing consumers may use synchronous require() | Define supported entrypoints, add import tests, document async migration |
| Pairing lifecycle race | High | Pairing can run before Mongo credentials load or execute more than once | Auth-ready gating and duplicate scheduling protection are implemented; mocked connection lifecycle tests remain pending |
| MongoDB auth data loss/masking | High | Read failures can be treated as absent records or cache state can diverge from durable storage | Error propagation, durable-write-before-cache, explicit owned-client close and failure tests are implemented; production Mongo integration test remains pending |
| Custom socket patch conflicts | High | Monkey patches may rely on legacy socket internals | Convert patches to isolated feature adapters and capability checks |
| Version/default drift | Medium | Different WhatsApp version identifiers can diverge | One release-aligned source of truth |
| False-green CI | High | passWithNoTests allows empty test suite to pass | Jest now fails on empty test discovery; repository-wide syntax validation runs before tests |
| Dependency audit findings | High | Initial CI dependency installation reported 107 advisories in the full dependency graph. After moving lint-only packages out of production, refreshing vulnerable direct dependencies and making sticker formatting optional, the production-only audit is down to 2 findings: 1 critical nested protobufjs 6.8.8 and 1 high @meta.inc/libsignal | Run and triage production-only and full dependency audits; update dependencies in isolated, tested batches |
| Legacy LID/session routing | Critical | Hosted domains and mapping APIs are only partially aligned; PN-to-LID session migration and full v7 routing are not complete | Port upstream v7 Signal repository and add fixture-based PN/LID/hosted session migration tests |
| Package metadata drift | Low | Incorrect repository links/version metadata mislead consumers | Correct package metadata and changelog in release phase |

## Release blockers
- No migration release until auth/Signal fixtures pass.
- No migration release until ESM/CJS behavior is explicitly tested and documented.
- No migration release until CI proves that tests were discovered and executed.
- No migration release until media security and retry behavior are checked against upstream v7.2.3.
- No merging into main until a manual test with a disposable WhatsApp account succeeds.