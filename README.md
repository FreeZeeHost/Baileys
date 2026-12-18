# @freezeehost/baileys

FreeZeeHost-maintained distribution based on the official **WhiskeySockets/Baileys v7.2.3** source.

- Node.js 20 or newer
- TypeScript source, ESM package
- Official v7 socket, protocol, Signal and protobuf implementation
- Small FreeZeeHost message convenience helpers
- Optional pairing-code flow
- Session persistence is caller-controlled; no database is required

## Install

```bash
npm install github:FreeZeeHost/Baileys
```

## Multi-file authentication

```ts
import makeFreeZeeSocket, { useMultiFileAuthState } from '@freezeehost/baileys'

const { state, saveCreds } = await useMultiFileAuthState('./auth')
const sock = makeFreeZeeSocket({ auth: state })

sock.ev.on('creds.update', saveCreds)
sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
  if (qr) console.log('QR available')
  if (connection === 'close') console.log('Disconnected', lastDisconnect?.error)
})
```

## Pairing code

```ts
import makeFreeZeeSocket, { useMultiFileAuthState } from '@freezeehost/baileys'

const { state, saveCreds } = await useMultiFileAuthState('./auth')
const sock = makeFreeZeeSocket({
  auth: state,
  phoneNumber: '6281234567890',
  usePairingCode: true
})

sock.ev.on('creds.update', saveCreds)
sock.ev.on('pairing-code', code => console.log('Pairing code:', code))
```

## Session storage

Use the built-in `useMultiFileAuthState` or `useSQLiteAuthState`, or provide your own implementation of Baileys' `AuthenticationState`. This package does not connect to MongoDB or restore sessions automatically.

## FreeZeeHost message helpers

The wrapper adds `smsg()` to normalize a message and provide `reply()`, `react()`, `forward()`, `replyImage()`, `replyVideo()`, `replyAudio()`, and `replyDocument()`. It also retains the small VIP/ghost-mode and deleted-message cache helpers. Core Baileys methods are not replaced.

## Upstream and migration notes

The protocol engine is sourced from [WhiskeySockets/Baileys v7.2.3](https://github.com/WhiskeySockets/Baileys/tree/20e78d40fc25d378b3b396209e428dac3d79905f). Core protocol internals were replaced rather than layered beside the old implementation, avoiding a second Baileys runtime and duplicate protobuf tree.

## Development

```bash
npm install
npm run typecheck
npm run build
npm test
```

The GitHub Actions workflow checks Node.js 20 and 22.
