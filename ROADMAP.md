# Baileys v7.2.3 Migration Roadmap

Target: upstream WhiskeySockets/Baileys v7.2.3
Working branch: upgrade/baileys-v7.2.3
Base: main

## Phase 0 — Baseline and safety
- [x] Create isolated migration branch.
- [x] Inventory tracked source paths and package metadata.
- [x] Record first-pass migration risks.
- [ ] Capture baseline test/build results in a Node 20+ environment.
- [ ] Identify all public exports and documented custom APIs from README and declarations.

## Phase 1 — Upstream compatibility analysis
- [ ] Pin exact upstream v7.2.3 package/workspace dependency graph.
- [ ] Review v7.0, v7.1 and v7.2 migration guides and security advisories.
- [ ] Map legacy modules to upstream v7 modules.
- [ ] Define ESM-first public API and any asynchronous CommonJS bridge.
- [ ] Define auth-state serialization compatibility and rollback plan.

## Phase 2 — Runtime foundation
- [ ] Port upstream socket, Noise, Signal, binary, retry and media implementations.
- [ ] Adopt protococktail-generated protocol assets; remove legacy pbjs/pbts runtime generation.
- [ ] Align Node engine and runtime dependencies to upstream.
- [ ] Add build, lint, API-gate and test scripts that fail when no tests are discovered.
- [ ] Preserve upstream security hardening; do not reintroduce legacy unsafe URL/media behavior.

## Phase 3 — FreeZeeHost feature adapters
- [ ] Hybrid QR/phone pairing, with auth-ready gating and single-flight pairing.
- [ ] Mongo auth adapter with explicit client lifecycle, surfaced storage errors and awaited writes.
- [ ] Socket helper/serializer compatibility layer.
- [ ] Anti-delete and bounded message cache.
- [ ] Media proxy/deduplication and media metadata helpers.
- [ ] Activity logger, webhook/API bridge and task queue.
- [ ] Meta AI/rich-message helpers and status extensions.
- [ ] Persona/ghost/privacy options behind explicit opt-in configuration.
- [ ] Keep each feature isolated; no wholesale monkey-patching of upstream internals.

## Phase 4 — Regression and security validation
- [ ] Unit tests for adapters and caches.
- [ ] Auth migration tests using fixture credentials (never live user credentials).
- [ ] Pairing lifecycle tests with mocked transport.
- [ ] Socket connect/reconnect/close tests.
- [ ] Message, media, group, newsletter and app-state smoke tests.
- [ ] CJS/ESM import tests and TypeScript declaration checks.
- [ ] Dependency audit and review of upstream security changes.
- [ ] CI must fail on missing tests or build/type errors.

## Phase 5 — Release preparation
- [ ] Update package metadata, README installation paths and changelog.
- [ ] Document breaking changes and migration steps for existing consumers.
- [ ] Produce feature parity matrix and known limitations.
- [ ] Open draft PR; do not merge to main until CI and manual WhatsApp test pass.

## Non-negotiable safeguards
- Never commit real auth/session credentials or .env values.
- Never overwrite main during migration.
- Never claim a feature works without a test or explicit manual verification.