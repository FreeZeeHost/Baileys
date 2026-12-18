# @freezeehost/baileys

FreeZeeHost-maintained distribution based on the official **WhiskeySockets/Baileys v7.2.3** source.

- Node.js 20 or newer
- TypeScript source, ESM package
- Official v7 socket, protocol, Signal and protobuf implementation
- FreeZeeHost MongoDB authentication helper
- Optional automatic pairing-code flow through `makeFreeZeeSocket`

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

## MongoDB authentication

Install the MongoDB driver (included as a runtime dependency) and configure:

```bash
MONGO_URL='mongodb://127.0.0.1:27017'
MONGO_DB='freezee-baileys'
SESSION_NAME='freezee-session'
```

Then:

```ts
import makeFreeZeeSocket from '@freezeehost/baileys'

const sock = makeFreeZeeSocket({
  phoneNumber: '6281234567890',
  usePairingCode: true
})
```

You can also pass `mongoAuth: { mongoUrl, dbName, collectionName }` explicitly. When an explicit `auth` state is supplied, MongoDB auto-loading is disabled.

## Upstream and migration notes

The protocol engine is sourced from [WhiskeySockets/Baileys v7.2.3](https://github.com/WhiskeySockets/Baileys/tree/20e78d40fc25d378b3b396209e428dac3d79905f). Core protocol internals were replaced rather than layered beside the old implementation, avoiding a second Baileys runtime and duplicate protobuf tree.

The previous FreeZeeHost socket patcher depended on many private `conn.msg.*` methods that no longer exist in v7. Those extensions are **not silently advertised as supported** in this migration. They require individual reimplementation against the public v7 socket API before being restored.

## Development

```bash
npm install
npm run typecheck
npm run build
npm test
```

The GitHub Actions workflow checks Node.js 20 and 22.
