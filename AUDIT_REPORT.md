# Baileys v7.2.3 Migration Audit

Date: 2026-12-17
Target upstream: WhiskeySockets/Baileys v7.2.3
Scope: first-pass source and metadata audit of the existing FreeZeeHost fork.

## Executive summary

This repository is not a thin wrapper. It is a substantial Baileys-derived implementation with a custom socket stack, Signal implementation, protobuf tree, WABinary/WAM/WAUSync layers, MongoDB auth, and a large custom socket patcher. A safe migration cannot be done by changing package.json or copying only the upstream package metadata.

The correct strategy is to port the official v7.2.3 runtime foundation first, then re-apply FreeZeeHost features through isolated adapters/patches and verify each capability.

## Repository inventory

- Root: package.json, package-lock.json, README.md, CHANGELOG.md, LICENSE, index.js, build-index.js, fix-paths.js.
- WAProto: .proto source and generated JS/TS/MJS artifacts.
- lib/Defaults: WhatsApp version defaults, connection defaults, MCC data.
- lib/Signal: custom Signal group/session/key implementation and libsignal adapter.
- lib/Socket: client/websocket, socket layers, community, chats, groups, business, messages send/receive, newsletter, USync.
- lib/Store: in-memory and cache-manager stores, ordered dictionary, object repository.
- lib/Types: auth, events, messages, socket, signal, state, groups, newsletter, product and other declarations.
- lib/Utils: auth, crypto, history, message generation, media, retry, Noise, validation, Mongo auth, hybrid socket factory, socket patcher, activity logging, API bridge, task queue.
- lib/WABinary, lib/WAM, lib/WAUSync: protocol and synchronization layers.
- examples/basic-bot.js and GitHub Actions CI.

## Confirmed migration blockers and risks

1. Major-version architecture change: upstream 7.2.3 is ESM-first TypeScript with a Rust-backed core and workspace packages (baileys-core, libsignal, protococktail). Existing fork is CommonJS-first JavaScript and exports a custom generated WAProto tree. This is a high-risk runtime/API port.
2. CommonJS compatibility: existing require() entrypoints cannot simply continue to require the upstream v7 package synchronously. Compatibility must use an explicit async/dynamic-import boundary or a maintained ESM bridge; synchronous CommonJS consumers may need a documented breaking change.
3. Signal internals: fork aliases libsignal to @meta.inc/libsignal and has direct internal Signal implementation. Upstream now uses its workspace libsignal; private import paths and serialized key compatibility need tests before replacement.
4. Protocol generation: fork uses protobufjs CLI (pbjs/pbts) against WAProto.proto. Upstream ships protocol data through protococktail; do not regenerate from the old proto or mix incompatible generated artifacts.
5. Socket lifecycle: makeFreeZeeSocket builds the socket from legacy internal layers, starts pairing timers immediately, and may load Mongo auth asynchronously after socket construction. This creates ordering/race risks and may request pairing twice.
6. Mongo auth: Mongo client lifecycle is not exposed/closed; read errors are caught and returned as null, potentially disguising storage outages as missing auth records. Writes should be awaited and tested for consistency.
7. Custom patcher surface: socket-patcher.js is a large cross-cutting extension point (message helpers, anti-delete/cache, media helpers, API bridge, activity logging, etc.). Patching upstream socket internals directly risks breakage. Inventory each patch and move it to a feature adapter with capability checks.
8. Metadata drift: package.json is 2.1.6 while CHANGELOG has 2.1.7; homepage/repository links point at FreeZeeHostProject/Baileys rather than FreeZeeHost/Baileys.
9. Protocol version drift: WhatsApp version identifiers differ between generics, proto source and defaults. They must be sourced from one official release-aligned constant, not manually maintained in multiple locations.
10. Test reliability: current test command uses jest --passWithNoTests, so CI can succeed with zero tests. Migration needs mandatory test discovery and smoke tests.
11. Dependency surface: legacy package includes protobufjs/protobufjs-cli, aliased libsignal, music-metadata, sharp optional handling, ws and several utility dependencies that differ from upstream. Dependency changes must follow actual import usage, not blind replacement.

## Required compatibility gates

- Existing persisted auth state can be loaded and saved without losing credentials or Signal keys.
- QR and phone-number pairing both work; pairing is attempted only after auth is ready and connection state permits it.
- Reconnect, logout, close and credential update event behavior is verified.
- Message send/receive, media download/upload, groups, newsletters, LID mapping, app-state sync and retry behavior pass smoke tests.
- Every retained custom feature has an isolated regression test or is explicitly marked unsupported.
- CJS/ESM entrypoints and TypeScript declarations accurately describe the actual runtime.
- No credentials, session files or private environment values are committed.

## First-pass conclusion

Do not replace the legacy tree in-place yet. The safest route is an upstream v7.2.3 runtime port with a FreeZeeHost compatibility layer, preserving custom features one subsystem at a time. The working branch is intentionally separate from main.