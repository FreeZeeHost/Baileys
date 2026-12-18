# @freezeehost/baileys

**FreeZeeHost edition of WhatsApp Web API for Node.js**, migrated to the official [WhiskeySockets/Baileys v7.2.4](https://github.com/WhiskeySockets/Baileys/tree/e3e205501c4f74157332651ea75fa6b7a195c549) source.

This repository keeps the Baileys protocol implementation as the single core runtime and adds a deliberately small set of FreeZeeHost conveniences. It is not a second protocol implementation and does not automatically manage your database or bot framework.

## At a glance

| Item | Details |
| --- | --- |
| Package | `@freezeehost/baileys` |
| Current base | Official Baileys v7.2.4 |
| Runtime | Node.js 20.19+ |
| Module formats | CommonJS, ESM, TypeScript |
| Source | TypeScript |
| License | MIT |
| Session storage | Caller-managed: multi-file, SQLite, or custom AuthenticationState |
| Database required | No |
| Automatic MongoDB restore | No |

The package ships **CommonJS and ESM builds from the same TypeScript source**, plus TypeScript declarations for both module systems. Both builds share the same dependency tree; there is no second Baileys implementation or duplicated protobuf package.

## Feature list

### 1. Official Baileys v7.2.4 core

The protocol and socket layer comes from the pinned official upstream source. The repository includes the upstream capabilities exposed by that version, including:

- WhatsApp Web socket connection, QR login and pairing-code API.
- WhatsApp authentication credentials and Signal key handling.
- Encrypted message sending and receiving.
- Text, quoted, media and document messages.
- Image, video, audio, sticker and other supported media upload/download flows.
- Message receipts, read receipts, reactions, edits and revocations.
- Poll creation and vote aggregation helpers.
- Group metadata and participant actions.
- Chats, contacts, presence and message history synchronization.
- Newsletter/channel operations and related events supported by upstream.
- Link previews, media re-upload/retry handling and message processing utilities.
- App-state synchronization and the protocol utilities/types exported by Baileys.
- Scheduled messages (send, receive, cancel) and scheduled-message reveal handling.
- Sticker packs containing up to 60 stickers.
- WhatsApp username validation, lookup, and username-key helpers.

The exact WhatsApp-side availability of a protocol operation can change independently of this package. A method being present does not guarantee that WhatsApp currently accepts every message type or experimental payload.

### 2. FreeZeeHost additions currently included

These are the custom additions that remain in the current source. They are installed by `makeFreeZeeSocket()`; they do not replace the upstream socket implementation.

| Feature | What it does | Important limitation |
| --- | --- | --- |
| `makeFreeZeeSocket()` | Creates the official Baileys socket and installs the small compatibility layer. | It does not manage a bot framework or automatically reconnect your application. |
| Pairing-code flow | Optional `phoneNumber` + `usePairingCode`; emits the generated code through `pairing-code`. | Your app still handles connection lifecycle and credential saving. |
| `smsg(message)` | Adds normalized message fields such as `id`, `chat`, `sender`, `isGroup`, `mtype`, `msg`, `text`, `prefix`, `command`, `args`, and `query`. | Command prefix detection is intentionally basic: `.`, `/`, `!`, or `#`. |
| Message shortcuts | Adds `reply()`, `react()`, `forward()`, `replyImage()`, `replyVideo()`, `replyAudio()`, and `replyDocument()` to a message returned by `smsg()`. | These are convenience wrappers over the official `sendMessage()` method. |
| Deleted-message cache | Keeps recent active and revoked messages in one bounded in-memory cache and emits `message.delete` when a supported revoke update matches a cached message. | Combined cache limit is 2,000 messages; revoking a message changes its cache state instead of storing it twice. The cache is volatile and cannot recover messages received before startup or already evicted. |
| VIP allowlist | `setVIP(jid, enabled)` manages JIDs allowed through ghost mode's read-receipt filter. | It is an in-memory list and is not persisted. |
| Ghost mode | Setting `sock.ghostMode = true` filters calls through `sock.readMessages()` so only VIP chats are marked read. | It does not make the account invisible and does not suppress every possible WhatsApp presence/read signal. |
| Auto-read | Setting `sock.autoRead = true` marks incoming chat `notify` messages as read. | Status updates have a separate switch. |
| Auto-read status | Set `sock.autoReadStatus = true` (or `autoReadStatus: true` at socket creation) to mark incoming status updates as viewed. | Defaults to `false`; does not enable ordinary chat auto-read. |
| Auto-react status | Set `sock.autoReactStatus = true` and optionally `sock.autoReactStatusEmoji = '🔥'` to react to incoming status updates. | Defaults to `false` and `❤️`; reactions are sent only when the status sender JID is present. |
| Auto-typing | `sock.autoTyping(jid, task, intervalMs?)` sends `composing` while an async task runs, refreshes it, then sends `paused` in `finally`. | Wrap the work for one chat; presence update errors are ignored so they do not break the task. |
| Auto-recording | `sock.autoRecording(jid, task, intervalMs?)` uses the same lifecycle for `recording`/`paused` presence. | This signals recording presence only; it does not create or send an audio message. |
| Send queue | Set `sendQueue: true` (or a `SendQueueOptions` object) at socket creation. Routes every `sendMessage()` call through a serialised, rate-limited queue with automatic retry. `sock.sendQueue` exposes `enqueue()`, `flush()`, `clear()`, `close()`, `size` and `getStats()`. | The queue serialises output only; incoming messages and events are unaffected. |
| Connection monitor | `sock.connectionMonitor` is installed automatically by `makeFreeZeeSocket()`. Call `getHealth()` for the current state, `getHistory()` for past connections, and `explainLastDisconnect(isLoggedIn)` for a human-readable reconnect decision. | It only observes existing Baileys events; it never reconnects on its own. |
| `createMemoryStore()` | Dependency-free in-memory store with bounded entries, optional per-key TTL, and an approximate byte budget with LRU eviction. Supports `get()`, `set()`, `delete()`, `has()`, `clear()`, `prune()`, `keys()`, `size`, and `bytes`. | No timers are kept while the store is idle. |
| `createSendQueue()` | Standalone send queue for use outside `makeFreeZeeSocket`. Supports `maxPerWindow`, `windowMs`, `maxRetries`, `retryDelayMs`, and `onRetry` callback. | Works as a plain utility; no Baileys dependency required. |
| `installConnectionMonitor()` | Standalone connection monitor for use outside `makeFreeZeeSocket`. | Same as `sock.connectionMonitor` above. |

### Protobuf wire helpers

The generated `proto` namespace remains the source of truth for known WhatsApp schemas. Use its existing `encode()`, `decode()`, `create()`, `fromObject()`, `toObject()`, and `verify()` methods; this package does not ship a second protobuf runtime.

For fields missing from the generated schema, the package exports low-level wire primitives:

- Unsigned varints: `encodeVarint()` / `decodeVarint()`, including 64-bit values with `bigint` when needed.
- Field encoders: `varintField()`, `int32Field()`, `int64Field()`, `sint32Field()`, `sint64Field()`, `stringField()`, `bytesField()`, `boolField()`, `fixed32Field()`, and `fixed64Field()`.
- Scalar decoders: `decodeBool()`, `decodeInt32()`, `decodeInt64()`, `decodeString()`, `decodeFixed32()`, and `decodeFixed64()`.
- `zigZagEncode()` / `zigZagDecode()` for signed integer mapping.
- `readProtoFields()` reads all protobuf wire types, including fixed-width fields and groups. `readFields()` keeps its prior varint/length-delimited contract for existing group-history code.

These helpers are for unknown/experimental fields only. They do not replace generated message schemas; verify field numbers and payload semantics before sending experimental WhatsApp payloads.

For known generated schemas, the higher-level helpers below reuse the codec passed by the caller. The current bundled `protococktail` code generation does not expose a runtime `verify()` method on message codecs, so the helpers use a codec verifier when one exists or an optional caller-supplied validator. TypeScript's generated message types still provide compile-time field typing; use a caller validator when untrusted runtime payloads need field/enum checks:

- `verifyProtoMessage(codec, message, validator?)` returns the codec/caller validator error or `null`. Without either verifier, it returns `null` and does not claim runtime schema validation.
- `assertProtoMessage(codec, message, validator?)` throws a `Boom` client-input error when the available validator rejects the payload.
- `encodeProtoMessage(codec, message, validator?)` applies available validation then returns encoded bytes.
- `decodeProtoMessage(codec, bytes, validator?)` decodes and applies available validation.
- `fromProtoObject(codec, object)` and `toProtoObject(codec, message)` use the generated conversion methods.
- `roundTripProtoMessage(codec, message)` validates, encodes, and decodes through the same schema.

Example using the generated message schema:

```ts
import { proto, encodeProtoMessage, decodeProtoMessage, verifyProtoMessage } from '@freezeehost/baileys'

const message = { conversation: 'hello' }
const validateMessage = value => typeof value.conversation === 'string' ? null : 'conversation must be a string'\nconst validationError = verifyProtoMessage(proto.Message, message, validateMessage)

if (validationError) {
  throw new Error(validationError)
}

const bytes = encodeProtoMessage(proto.Message, message)
const decoded = decodeProtoMessage(proto.Message, bytes)
console.log(decoded.conversation)
```

Pass the relevant generated codec for interactive, poll, event, product, newsletter, or other message schemas. The helper layer deliberately does not hardcode a second copy of WhatsApp's evolving schema names or field definitions.

### JID and message helpers

WABinary continues to export its existing `jidDecode()`, `jidEncode()`, `jidNormalizedUser()`, and domain predicates. Additional helpers validate/classify addresses without rewriting them:

- `isJid(jid)`: validates a known WhatsApp JID server and local-part structure.
- `isJidUser(jid)`: recognizes PN, LID, hosted PN/LID, and legacy `c.us` user addresses.
- `getJidType(jid)`: returns `user`, `group`, `broadcast`, `newsletter`, `bot`, or `call` for valid addresses.
- `getMessageText(content)`: extracts common text/captions, poll titles, and interactive reply labels/IDs after wrapper normalization.
- `getMessageMediaType(content)` / `isMediaMessage(content)`: classify image, video, audio, sticker, and document payloads after wrapper normalization.
- `getReconnectDiagnostics(context)`: evaluates the default reconnect policy once and returns its decision, reason, status name, and selected delay (including jitter) for structured logs.

### 3. Authentication and session storage

The package does not connect to MongoDB, restore sessions automatically, or require a database.

Available choices:

- **SQLite:** `useSqliteAuthState({ dbPath })` stores credentials and Signal keys in a SQLite database. It uses transactions and is the recommended built-in option for a persistent production session.
- **Multi-file:** `useMultiFileAuthState(folder)` stores credentials and keys as files. It remains available for development and migration, but its own source documentation recommends SQLite for production and warns against sharing the same folder between multiple processes.
- **Custom storage:** pass your own Baileys `AuthenticationState` to `makeFreeZeeSocket()`.

SQLite automatically uses `better-sqlite3` when available, then falls back to Node's built-in `node:sqlite` on Node.js 22.13+ (no native addon required). This makes SQLite auth practical on Termux. You can choose a driver explicitly with `useSqliteAuthState({ dbPath, driver: 'node:sqlite' })` or `driver: 'better-sqlite3'`. Install `better-sqlite3` only if you need that driver:

```bash
npm install better-sqlite3
```

The SQLite adapter returns a `close()` method. Close the database cleanly when your application shuts down.

**Security:** auth files and the SQLite database contain credentials and Signal keys that can grant access to a WhatsApp session. When this adapter opens `dbPath` itself, it restricts the database and existing SQLite `-wal`/`-shm` sidecars to mode `0600` on POSIX systems. If you pass a pre-opened `database` handle, you are responsible for its file and sidecar permissions; on Windows, use restrictive filesystem ACLs. Keep backups private, never commit or publicly upload auth data, and do not share one session between unrelated users or services.

## Installation

Install from GitHub:

```bash
npm install github:FreeZeeHost/Baileys
```

Or install from a published package version if one is available for your release.

## Module compatibility

Choose the import style that matches your project. TypeScript users can use either style and receive matching declarations.

**CommonJS**

```js
const makeFreeZeeSocket = require('@freezeehost/baileys').default
const { useMultiFileAuthState } = require('@freezeehost/baileys')
```

**ES Modules**

```js
import makeFreeZeeSocket, { useMultiFileAuthState } from '@freezeehost/baileys'
```

**TypeScript**

```ts
import makeFreeZeeSocket, { useMultiFileAuthState } from '@freezeehost/baileys'
```

TypeScript declarations are emitted separately for the ESM and CommonJS entry points so Node-style module resolution can select the matching types.

## Quick start — persistent multi-file session

```ts
import makeFreeZeeSocket, { useMultiFileAuthState } from '@freezeehost/baileys'

const { state, saveCreds } = await useMultiFileAuthState('./auth')
const sock = makeFreeZeeSocket({ auth: state })

sock.ev.on('creds.update', saveCreds)

sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
  if (qr) console.log('Scan QR:', qr)
  if (connection === 'close') {
    console.log('Connection closed:', lastDisconnect?.error)
    // Decide when/how to reconnect in your application.
  }
})

sock.ev.on('messages.upsert', ({ messages, type }) => {
  if (type !== 'notify') return

  for (const message of messages) {
    const m = sock.smsg(message)
    console.log(m.chat, m.sender, m.text, m.command, m.args)
    if (m.isCommand && m.command === 'ping') {
      void m.reply('Pong!')
    }
  }
})
```

## Quick start — pairing code

```ts
import makeFreeZeeSocket, { useSqliteAuthState } from '@freezeehost/baileys'

const { state, saveCreds, close } = await useSqliteAuthState({
  dbPath: './auth/session.sqlite'
})

const sock = makeFreeZeeSocket({
  auth: state,
  phoneNumber: '6281234567890',
  usePairingCode: true
})

sock.ev.on('creds.update', saveCreds)
sock.ev.on('pairing-code', code => {
  console.log('Enter this pairing code in WhatsApp:', code)
})

// On application shutdown, call close() after stopping socket activity.
```

## FreeZeeHost helper examples

Automatic presence/read behavior can be enabled when creating the FreeZeeHost socket:

```ts
const sock = makeFreeZeeSocket({
  auth: state,
  autoTyping: true, // show composing for incoming chats until the bot replies
  autoRead: true,   // automatically send read receipts for incoming chat messages
  autoReadStatus: true, // automatically view incoming WhatsApp statuses
  autoReactStatus: true, // automatically react to incoming WhatsApp statuses
  autoReactStatusEmoji: '🔥' // reaction emoji; defaults to ❤️
})
```

All automatic actions default to `false` except the configured status-reaction emoji, which defaults to `❤️`. `autoTyping` has a 60-second safety timeout and refreshes composing presence while waiting for the bot's reply. The manual `sock.autoTyping(jid, task)` helper remains available for precise task-scoped control.

```ts
// Normalize a Baileys message and use the convenience methods.
const m = sock.smsg(message)

await m.reply('Hello!')
await m.react('🔥')
await m.replyImage('./image.jpg', 'Image caption')
await m.replyAudio('./voice-note.ogg', true)

// Auto-read and status actions can also be toggled after socket creation.
sock.autoRead = true
sock.autoReadStatus = true
sock.autoReactStatus = true
sock.autoReactStatusEmoji = '🔥'

// Show typing while an AI response or other async work is running.
await sock.autoTyping(jid, async () => {
  const answer = await askYourAI('Hello!')
  await sock.sendMessage(jid, { text: answer })
})

// Show recording presence while preparing a voice note.
await sock.autoRecording(jid, async () => {
  await prepareVoiceNote()
})

// Enable ghost mode and allow only selected chats to be marked read.
sock.setVIP('6281234567890@s.whatsapp.net', true)
sock.ghostMode = true

// Listen for deleted messages that were captured in the in-memory cache.
sock.ev.on('message.delete', ({ jid, id, message: original }) => {
  console.log('Message revoked:', jid, id, original)
})

// Route outgoing messages through a rate-limited queue with retry (optional).
const queued = makeFreeZeeSocket({
  auth: state,
  sendQueue: { maxPerWindow: 5, windowMs: 1000, maxRetries: 3, retryDelayMs: 500 }
})
await queued.sendQueue.flush()

// Watch connection health and diagnose disconnects.
const health = queued.connectionMonitor.getHealth()
console.log(health.status, health.uptimeMs, health.lastReason)
const explanation = queued.connectionMonitor.explainLastDisconnect(true)
console.log(explanation.reason, explanation.delayMs)
```

## Baileys v7.2.4 additions

- **Scheduled messages:** send, receive, decrypt, and cancel scheduled messages using the upstream API.
- **Sticker packs:** create and send sticker packs with up to 60 stickers.
- **Usernames:** validate usernames, resolve username lookups, and work with username keys.
- **SQLite on Termux:** `useSqliteAuthState()` can use Node's built-in `node:sqlite` on Node.js 22.13+ without installing a native addon.
- **Interactive messages:** the upstream behavior no longer sends legacy `buttonsMessage`; use `replyButtons` or `interactive` instead.

These features are inherited from upstream v7.2.4; they are not separate FreeZeeHost implementations.

## Public exports and aliases

- Default export: `makeFreeZeeSocket`
- `makeWASocket`: direct official upstream socket factory.
- `makeFreeZeeSocket`: upstream socket with FreeZeeHost helpers.
- `makeConn`, `makeClient`, `makeWA`: aliases of `makeFreeZeeSocket`.
- Upstream utility, type, default, WABinary, WAM and WAUSync exports are re-exported from the package entry point.

Use `makeWASocket()` when you want the upstream socket without the FreeZeeHost compatibility additions. Use `makeFreeZeeSocket()` when you want the additions described above.

## Interactive buttons migration (v7.2.4)

Legacy `buttonsMessage` payloads are no longer sent. Replace old code that passes `buttons` and `headerType` directly to `sendMessage()` with `replyButtons`:

```ts
import { getInteractiveResponse } from '@freezeehost/baileys'

// Send up to 10 quick-reply buttons.
await sock.sendMessage(jid, {
  replyButtons: {
    body: 'Pilih menu:',
    footer: 'NyXz Xcro',
    buttons: [
      { id: 'menu', text: 'MENU' },
      { id: 'owner', text: 'OWNER' }
    ]
  }
})
```

For a richer native-flow message, use `interactive.nativeFlow`:

```ts
await sock.sendMessage(jid, {
  interactive: {
    body: 'Pilih tindakan:',
    footer: 'NyXz Xcro',
    nativeFlow: {
      buttons: [
        { type: 'quick_reply', id: 'profile', text: 'Profil' },
        { type: 'quick_reply', id: 'settings', text: 'Pengaturan' }
      ]
    }
  }
})
```

Read button/list/template/native-flow replies with the shared response helper:

```ts
sock.ev.on('messages.upsert', ({ messages, type }) => {
  if (type !== 'notify') return

  for (const message of messages) {
    const response = getInteractiveResponse(message)
    if (!response) continue

    // replyButtons replies are templateButtonReplyMessage responses.
    if (response.type === 'template' && response.id === 'menu') {
      void sock.sendMessage(message.key.remoteJid!, { text: 'Menu dipilih.' })
    }

    // interactive.nativeFlow replies are native_flow responses.
    if (response.type === 'native_flow' && response.id === 'profile') {
      void sock.sendMessage(message.key.remoteJid!, { text: 'Ini profil kamu.' })
    }
  }
})
```

Notes:
- `replyButtons` is the straightforward replacement for ordinary quick-reply buttons.
- `interactive.nativeFlow` supports quick replies and call-to-action buttons such as URL, call, and copy-code buttons.
- WhatsApp expects either quick replies (up to 10) or call-to-action buttons (up to 3) in a native-flow message; do not mix the two.
- A raw `buttonsMessage` payload is rejected with an error instead of silently sending an unsupported message.
- Existing incoming legacy button replies are still normalized by `getInteractiveResponse()` as `type: 'buttons'`; `replyButtons` replies return `type: 'template'`, while `interactive.nativeFlow` replies return `type: 'native_flow'`.

## Advantages

- **Upstream-first:** protocol code is based on the official Baileys v7.2.4 source, rather than an independently maintained fork of the protocol internals.
- **One core runtime:** no parallel Baileys implementation, duplicate protobuf tree, or MongoDB runtime dependency.
- **Flexible authentication:** choose SQLite, multi-file auth, or your own `AuthenticationState`.
- **Convenient bot ergonomics:** `smsg()` and reply/media shortcuts reduce repetitive message-handling code.
- **Useful small extras:** optional pairing-code event, VIP/ghost-mode read filtering, auto-read and a bounded deleted-message cache.
- **Typed source:** TypeScript source and declarations are generated by the build.

## Limitations and trade-offs

- **Dual module output:** CommonJS and ESM are both supported, generated from one TypeScript source tree. TypeScript declarations are provided for each module format.
- **Node.js 20.19+:** older Node.js versions are outside the declared engine range.
- **No automatic session persistence:** if you omit `auth`, the wrapper creates an in-memory auth state. It is temporary and will not preserve a login after process restart. Supply a persistent auth state for real use.
- **No automatic reconnect manager:** applications must handle `connection.update`, backoff and reconnect policy.
- **Multi-file auth trade-off:** it is not safe to share one auth folder between multiple processes; prefer SQLite for that use case.
- **SQLite driver:** Node.js 22.13+ can use built-in `node:sqlite`; older Node.js 20 runtimes need the optional `better-sqlite3` driver.
- **Anti-delete is best-effort:** it only sees messages cached by this running process, within the 2,000-message limit.
- **Experimental WhatsApp payloads:** protocol-level support can be removed or rejected by WhatsApp without notice. Do not treat undocumented message payloads as stable APIs.

## Legacy features not carried into this v7 migration

The previous FreeZeeHost patcher had grown into a very large collection of custom `conn.msg.*` methods and message aliases. Many of those methods depended on private socket internals or experimental/undocumented WhatsApp payloads. They were intentionally not copied into this release as a second compatibility framework.

The following legacy areas are **not part of the current FreeZeeHost helper API**:

- The large `conn.msg.*` namespace and its custom wrappers for invoices, orders, payment requests/receipts, product/shop/catalog messages and other business payloads.
- Experimental status, newsletter, bot-task/bot-invoke, event, call-log, advanced poll and interactive-message shortcut collections beyond the upstream APIs.
- The former AI-specific message metadata helpers (for example AI table/code/map/thinking/model/prompt/quota/source and persona/session metadata wrappers). These were protocol-payload helpers, not an AI provider, chatbot or model integration.
- Old webhook/API bridge, activity logger, task queue and MongoDB session restore/auto-connect modules.

These legacy helpers are not silently emulated. Use the supported upstream APIs where available, or implement application-specific behavior outside the Baileys core.

## Development and checks

```bash
npm install
npm run typecheck
npm run build
npm test
```

The GitHub Actions workflow checks Node.js 20 and 22. Tests cover module loading, TypeScript consumers, and the packed npm artifact; they are not a full live WhatsApp integration test suite.

## Upstream

- Official source: [WhiskeySockets/Baileys](https://github.com/WhiskeySockets/Baileys)
- Pinned upstream revision: [v7.2.4 source commit](https://github.com/WhiskeySockets/Baileys/tree/e3e205501c4f74157332651ea75fa6b7a195c549)
- Maintained by FreeZeeHost.
