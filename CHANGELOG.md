# Changelog

All notable changes to the `@freezeehost/baileys` project will be documented in this file.

## [2.1.8] - 2026-12-17
### Fixed
- MongoDB auth reads and deletes now surface storage failures instead of treating outages as missing session data.
- MongoDB auth cache is updated only after successful writes.
- MongoDB auth helper exposes an explicit close method for clients it creates.
- MongoDB and multi-file auth stores expose list/listIds for Baileys v7 auth migration.
- Multi-file auth corruption and real deletion errors are no longer silently treated as missing data; writes now keep a recoverable backup.
- Deprecated single-file auth now recognizes v7 key types and exposes record enumeration.
- Cacheable Signal key stores forward enumeration and update cache only after durable writes succeed.
- Added a batched migrateAuthState helper with optional destination de-duplication and record-ID verification.
- Added regression coverage for auth enumeration, cache consistency, corruption handling and migration batching.
- Corrected repository and homepage metadata to FreeZeeHost/Baileys.
- Removed Jest's passWithNoTests behavior so CI cannot report success with an empty test suite.
- CI now syntax-checks every tracked JavaScript entrypoint and source file before running Jest.

### Notes
- This release line is a maintenance patch for the existing implementation. It is not yet the upstream Baileys 7.2.3 runtime port.

# Changelog

All notable changes to the `@freezeehost/baileys` project will be documented in this file.

## [2.1.7] - 2026-06-04
### Added
- GitHub Actions CI for automated testing.
- Official Security Policy (`SECURITY.md`).
- This `CHANGELOG.md` for better project tracking.

## [2.1.6] - 2026-06-04
### Changed
- **Scoped Package Name**: Renamed to `@freezeehost/baileys`.
- **Lower Node Requirement**: Lowered to `>=20.0.0` for better compatibility.
- **LICENSE**: Updated to reflect FreeZeeHost Team maintenance.

## [2.1.5] - 2026-06-04
### Added
- **Meta AI Full Suite**: Support for Tables, Reels, Code Blocks, Grid Images, and more.
- **Advanced AI Behaviors**: Thinking indicators, User feedback, and Model branding.
- **Native WhatsApp Features**: Group Events, Status Q&A, In-Thread Surveys, Native Invoices/Orders.
- **Performance Engine**: Auto-Medic (Socket watchdog), Smart Media Proxy (Deduplication), and Stealth Mode.
- **Hybrid Pairing**: Intelligent auto-detection of QR vs Pairing Code.
- **TypeScript Types**: Full `.d.ts` definitions for all new features.

### Fixed
- Fixed critical "this.ctor" bug in Protobuf generation causing connection drops.
- Fixed "Invalid Media Type" error for rich messages.
- Fixed silent message drops by implementing the mandatory `botForwardedMessage` wrapper.

