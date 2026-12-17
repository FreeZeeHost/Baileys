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
- [x] Inspect upstream v7.2.3 workspace/package layout and package manifests.
- [x] Review v7 and v7.2 migration requirements for ESM, LIDs, protobuf helpers and auth stores.
- [x] Map major legacy subsystems and FreeZeeHost adapters.
- [x] Identify required auth key types: device-list, tctoken, identity-key and message-secret.
- [ ] Define the final ESM-first public API and asynchronous CommonJS bridge.
- [x] Add a batched auth-state migration helper with destination de-duplication and record-ID verification.
- [x] Expose the migration helper and single-file auth adapter from both CommonJS and ESM entrypoints.
- [x] Extend the deprecated single-file auth adapter with v7 key types, protobuf hydration and record enumeration.
- [x] Harden multi-file auth reads/deletes and add atomic backup recovery.
- [ ] Complete cross-version serialized auth compatibility and rollback validation.

## Phase 2 — Runtime foundation
- [ ] Port upstream socket, Noise, Signal, binary, retry and media implementations.
- [x] Add hosted PN/LID JID domains, numeric domain-type decoding and Signal address suffix mapping.
- [x] Add v7 LID lookup APIs, hosted-domain lookup support and atomic mapping persistence/cache updates.
- [ ] Complete the v7 LID-first session routing, device-list migration and PN-to-LID session migration; current socket routing remains legacy.
- [ ] Remove legacy successful-delivery ACK behavior to match v7 safety behavior.
- [ ] Replace legacy libsignal adapter with the upstream Rust-backed libsignal / baileys-core architecture.
- [ ] Align the WhatsApp Web version and binary dictionary only alongside matching protococktail definitions (do not bump version in isolation).
- [x] Add compatibility hydration for the v7 protobuf create() API while retaining the legacy fromObject() fallback.
- [ ] Adopt the complete protococktail package/assets and remove legacy pbjs/pbts runtime generation.
- [ ] Align Node engine and runtime dependencies to the upstream workspace.
- [ ] Add upstream build, lint, API-gate and test scripts.
- [ ] Preserve upstream security hardening; do not reintroduce legacy unsafe URL/media behavior.

## Phase 3 — FreeZeeHost feature adapters
- [x] Harden Mongo auth reads/writes, cache consistency and owned-client lifecycle.
- [x] Gate hybrid pairing on auth readiness; prevent Mongo failures from pairing with temporary credentials.
- [ ] Add pairing lifecycle tests with mocked transport and Mongo.
- [x] Add v7-compatible list / listIds enumeration to MongoDB and multi-file auth stores, including sender-key namespace collision handling.
- [x] Forward list / listIds through the cacheable Signal store and update cache only after durable writes succeed.
- [ ] Port socket helper/serializer compatibility layer.
- [ ] Port anti-delete and bounded message cache.
- [ ] Port media proxy/deduplication and media metadata helpers.
- [ ] Port activity logger, webhook/API bridge and task queue.
- [ ] Port Meta AI/rich-message helpers and status extensions.
- [ ] Keep persona/privacy options behind explicit opt-in configuration.
- [ ] Keep each feature isolated; do not wholesale monkey-patch upstream internals.

## Phase 4 — Regression and security validation
- [x] Add Mongo auth regression tests for read/write/delete failures, v7 protobuf hydration and record enumeration.
- [x] CI passes on Node.js 20.x and 22.x for the auth enumeration and cache-adapter changes (run 50030978466).
- [ ] Add auth migration tests using synthetic fixtures from upstream (never live user credentials).
- [ ] Add socket connect/reconnect/close and pairing lifecycle tests.
- [ ] Add message, media, group, newsletter and app-state smoke tests.
- [ ] Add CJS/ESM import tests and TypeScript declaration checks.
- [x] Refresh direct Axios/protobufjs/ws/music-metadata dependencies and move lint tooling out of production.
- [x] Reduce production audit from 26 findings to 2; remaining findings are in legacy @meta.inc/libsignal and its nested protobufjs 6.8.8.
- [ ] Replace legacy Signal package with upstream libsignal + baileys-core and re-run security audit.
- [ ] Run the complete upstream v7 test/build/API-gate matrix.

## Phase 5 — Release preparation
- [x] Correct repository metadata and document the staged migration.
- [x] Open draft PR; do not merge to main until the full runtime port and manual WhatsApp test pass.
- [ ] Produce final feature parity matrix and known limitations.
- [ ] Document breaking changes and migration steps for existing consumers.

## Important upstream v7 requirements

The official v7.2.3 codebase is a five-package pnpm workspace: baileys, baileys-core, protococktail, libsignal and baileys-voip. Its main library is ESM-only. A version bump or copying only the main socket files is not a valid port.

The v7 migration guide requires LID-aware auth storage, including lid-mapping, device-list and tctoken; v7.2 additionally requires message-secret. The protobuf API uses create() rather than the removed fromObject(). The upstream migration matrix validates old serialized auth states and message continuity using synthetic fixtures. These are release gates for this fork too.

## Non-negotiable safeguards

- Never commit real auth/session credentials or .env values.
- Never overwrite main during migration.
- Never claim a feature works without a test or explicit manual verification.
- The current branch is still a staged compatibility hardening effort, NOT yet a completed upstream v7.2.3 runtime port.

## Official runtime bridge checkpoint (2026-12-17)

- Added an isolated `@freezeehost/baileys/official` entry point that dynamically loads the official `@whiskeysockets/baileys` v7 runtime.
- The official package is an optional peer dependency pinned to the compatible `^7.2.3` range. The legacy FreeZeeHost factory remains the default and does not eagerly load the upstream package.
- The bridge is intentionally unpatched: it does not apply FreeZeeHost's custom socket patcher, watchdog, or convenience methods. This makes it possible to validate the upstream socket independently instead of pretending those extensions are already ported.
- The official v7 package brings the matching upstream `baileys-core`, `libsignal`, and `protococktail` packages. The upstream Baileys v7 package is ESM-only; this fork exposes the bridge asynchronously so CommonJS callers can cross the ESM boundary safely. The upstream `baileys-core` and `libsignal` packages provide dual module entry points, but that does not make the Baileys socket package itself CommonJS.
- Next: install the optional peer in a dedicated CI job, exercise QR/pairing and auth migration with disposable fixtures, then port the FreeZeeHost extensions as capability-checked adapters. Do not switch the default factory until those checks pass.
