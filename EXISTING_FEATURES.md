# Existing Features — Migration Inventory

This is a preservation checklist, not a claim that every feature has been runtime-tested. Feature names below are based on the repository README, exports and source inventory. Each item must be confirmed against implementation and tests during porting.

## Core Baileys surface
- Socket creation and socket layering (Socket/Client, community, groups, chats, business, newsletter).
- WABinary encode/decode, JID helpers, WAM and WAUSync.
- Signal session/group-key implementation and auth-state helpers.
- Message generation, send/receive, retry, media processing and download utilities.
- In-memory/cache-manager stores and TypeScript declarations.

## FreeZeeHost-specific extensions
- Hybrid QR and phone-number pairing via makeFreeZeeSocket.
- MongoDB-backed auth state via useMongoFileAuthState.
- Socket patcher with message convenience methods and helper extensions.
- Anti-delete/deleted-message cache and bounded message cache.
- Activity logger, API bridge/webhook forwarding and task queue.
- Media metadata and media proxy/deduplication helpers.
- Persona and privacy/ghost-mode related options described in README.
- Meta AI/rich-message helper family (tables, reels, code, grids, thinking, prompts, memory, quota, sources, capabilities, session metadata and related rendering metadata).
- Extended WhatsApp status/message helpers described in README.

## Compatibility policy
- Preserve public names where feasible, but do not preserve unsafe internals just for API parity.
- Add adapters around upstream v7 rather than modifying upstream core files unnecessarily.
- Mark features unavailable when upstream protocol/API no longer supports them; do not emulate unsupported protocol behavior.
- Require regression tests for auth, pairing, reconnect, message helpers, anti-delete, media and event behavior.