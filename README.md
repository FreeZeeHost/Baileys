<div align="center">
  <img src="https://files.catbox.moe/gw41eq.png" alt="@freezeehost/baileys" width="550"/>  

  <h1>@freezeehost/baileys</h1>
  <p><strong>The Most Advanced, High-Performance, and Feature-Rich WhatsApp Web Library for Node.js</strong></p>
  
  <p>
    <a href="https://npmjs.com/package/@freezeehost/baileys">
      <img src="https://img.shields.io/npm/v/@freezeehost/baileys?color=blue&style=for-the-badge&logo=npm" alt="npm version">
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License">
    </a>
    <a href="https://github.com/FreeZeeHost/Baileys/stargazers">
      <img src="https://img.shields.io/github/stars/FreeZeeHost/Baileys?color=yellow&style=for-the-badge&logo=github" alt="GitHub stars">
    </a>
  </p>
</div>

---

## ⚠️ PENTING: Disclaimer & Warning
Proyek ini **tidak berafiliasi** dengan WhatsApp atau Meta. Penggunaan library ini dapat melanggar [Ketentuan Layanan WhatsApp](https://www.whatsapp.com/legal).

*   **Risiko Ban**: Fitur seperti *Persona Switcher*, *Ghost Mode*, dan *Anti-Delete* adalah fitur eksperimental. Penggunaan yang berlebihan atau tidak bijak dapat menyebabkan nomor WhatsApp Anda diblokir secara permanen.
*   **Gunakan Akun Cadangan**: Kami sangat menyarankan untuk melakukan testing menggunakan nomor cadangan sebelum diimplementasikan ke akun utama.
*   **Tanggung Jawab**: Pengembang library ini tidak bertanggung jawab atas segala kerugian, termasuk namun tidak terbatas pada pemblokiran akun atau kehilangan data.

---

## 🆚 Perbedaan dengan Official Baileys
Library ini adalah "Performance Fork" dari WhiskeySockets Baileys dengan optimasi ekstrim untuk kebutuhan bot modern.

| Fitur | Official Baileys | @freezeehost/baileys |
|-------|------------------|----------------------|
| **Meta AI UI Support** | ❌ Terbatas | ✅ **Full Native Rendering** (Table, Reels, Code, Grid) |
| **Media Handling** | Standar | ✅ **Auto-Upload Buffer** & MMG Link Spoofing |
| **Koneksi** | Manual | ✅ **Hybrid Pairing** (Auto-detect QR/Pairing Code) |
| **Stabilitas** | Standar | ✅ **Auto-Medic** (Socket Self-Healing Watchdog) |
| **Privacy** | Standar | ✅ **Ghost Mode** & **Selective Read Receipts** |
| **Anti-Delete** | ❌ Tidak Ada | ✅ **Native Core Engine Integration** |
| **Performa** | Standar | ✅ **Smart Media Proxy** (SHA256 Deduplication) |
| **Identitas** | Tetap | ✅ **Persona Switcher** (iPhone/Android/Windows Spoofing) |

---

## 🔌 Instalasi (Plug & Play)

### Rekomendasi (via NPM)
```bash
npm install @freezeehost/baileys
```

### Versi Terbaru (via GitHub)
```bash
npm install github:FreeZeeHost/Baileys
```

### Drop-in Replacement
Jika Anda sudah memiliki bot berbasis Baileys, cukup ganti dependency di `package.json` Anda agar otomatis mendapatkan semua fitur premium FreeZee:
```json
"dependencies": {
  "baileys": "npm:@freezeehost/baileys@latest"
}
```

---


### Official Baileys v7 runtime (opt-in)

The FreeZeeHost socket and patcher remain the default runtime during the compatibility migration. To test the unmodified official WhiskeySockets v7.2.3 runtime without replacing existing integrations, install the optional peer and import the isolated entry point:

```bash
npm install @whiskeysockets/baileys@^7.2.3
```

CommonJS:

```js
const { makeOfficialWASocket } = require('@freezeehost/baileys/official')

async function start() {
  const sock = await makeOfficialWASocket({ auth: state, printQRInTerminal: true })
  return sock
}

start().catch(console.error)
```

ESM:

```js
import makeOfficialWASocket from '@freezeehost/baileys/official'
const sock = await makeOfficialWASocket({ auth: state, printQRInTerminal: true })
```

This adapter deliberately does **not** apply FreeZeeHost's custom socket patcher or watchdog. The official socket must be validated independently before any default-runtime switch. Keep the official package and its complete dependency tree installed; its v7 runtime uses the upstream `baileys-core`, `libsignal`, and `protococktail` packages.

## 🔥 Fitur Unggulan (2026 Edition)

### 🤖 Meta AI Style Messages
Kirim pesan dengan visual mewah yang biasanya hanya bisa dilakukan oleh bot resmi Meta AI.
-   📊 **AI Table**: `conn.aiTable(jid, title, rows)`
-   🎬 **AI Reels**: `conn.aiReels(jid, text, reels)`
-   💻 **AI Code**: `conn.aiCode(jid, language, code)`
-   🖼️ **AI Grid**: `conn.aiGridImage(jid, imageUrls)`
-   💭 **AI Thinking**: `conn.aiThinking(jid, description, steps)`
-   💬 **AI Prompts**: `conn.aiPrompts(jid, text, chips)`
-   🧠 **AI Memory**: `conn.aiMemory(jid, text, added, removed, disclaimer)`
-   📈 **AI Quota**: `conn.aiQuota(jid, text, remainingQuota, expirationSecs)`
-   🎨 **AI Imagine Type**: `conn.aiImagineMetadata(jid, text, imagineType)`
-   🧭 **AI Progress/Reasoning**: `conn.aiProgress(jid, steps)`
-   🌐 **AI Search Sources**: `conn.aiSources(jid, text, sources)`
-   📣 **AI Message Origin**: `conn.aiMessageOrigin(jid, text)`
-   🛍️ **Product Carousel**: `conn.productCarousel(jid, products)`
-   🆔 **AI Session Metadata**: `conn.aiSession(jid, text, sessionId, sessionSource)`
-   ⚡ **AI Capabilities**: `conn.aiCapabilities(jid, text, capabilities)`
-   🏷️ **AI Rendering Keywords**: `conn.aiRendering(jid, text, keywords)`
-   📊 **AI Metrics Tracking**: `conn.aiMetrics(jid, text, destinationId, destinationEntryPoint, threadOrigin)`
-   📦 **AI Conversation Context**: `conn.aiConversationContext(jid, text, contextBytes)`
-   🎫 **AI Bot Response ID**: `conn.aiBotResponseId(jid, text, botResponseId)`
-   👤 **AI Persona Switcher**: `conn.aiPersona(jid, text, personaId, invokerJid)`
-   📜 **AI Disclaimer & Timezone**: `conn.aiDisclaimer(jid, text, disclaimerText, timezone)`
-   🎵 **Status Attributions**: `conn.sendStatusMusic`, `conn.sendStatusWearable`, `conn.sendStatusExternalShare`, `conn.sendStatusAiCreated`, `conn.sendStatusReshare`
-   🎨 **Media Annotations**: `conn.sendMediaWithAnnotations(jid, mediaType, pathOrBuffer, annotations)`
-   🛑 **Limit Sharing**: `conn.sendLimitSharing(jid, sharingLimited, trigger, initiatedByMe)`
-   🗳️ **Poll V2 & V3**: `conn.sendPollV2`, `conn.sendPollV3`
-   ⏳ **Disappearing Setting**: `conn.setDisappearingMode(jid, durationSecs)`
-   🔤 **Styled Text Message**: `conn.sendStyledText(jid, text, font, textColor, backgroundColor)`
-   ❓ **Question Message**: `conn.sendQuestion(jid, content)`
-   💬 **Question Reply**: `conn.sendQuestionReply(jid, content)`
-   🛍️ **Send Catalog**: `conn.sendCatalog(jid, businessOwnerJid, title, desc, imageOrUrl)`
-   📦 **Send Product List**: `conn.sendProductList(jid, title, text, footer, btnText, sections, businessJid)`
-   🛡️ **Get Deleted Message**: `conn.getDeletedMessage(jid, id)`

### 🎭 Persona Identity Switcher
Ubah identitas perangkat bot Anda secara instan untuk menghindari deteksi sistem anti-bot.
```javascript
// Opsi: 'ios', 'android', 'windows', 'macos'
conn.setPersona('ios'); 
```

### 👻 Phantom Mode (Ghost Protocol)
Baca pesan tanpa memicu centang biru (Read Receipt). Mendukung pengecualian untuk orang tertentu (VIP).
```javascript
conn.ghostMode = true;
conn.setVIP("628xxx@s.whatsapp.net"); // Tetap kirim centang biru ke nomor ini
```

### 🩺 Auto-Medic (Self-Healing Socket)
Mendeteksi jika koneksi WhatsApp macet (Silent Failure). Jika dalam 45 detik tidak ada data, library melakukan *surgical reconnect* secara otomatis.

---

## 🚀 Quick Start
```javascript
const { default: makeFreeZeeSocket, useMultiFileAuthState } = require('@freezeehost/baileys');

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('./sessions');
    const conn = makeFreeZeeSocket({
        auth: state,
        phoneNumber: "628xxxxxxxx", // Masukkan nomor untuk otomatis mode Pairing Code!
    });

    conn.ev.on('creds.update', saveCreds);
    conn.onCommand('ping', (m) => conn.sendMessage(m.chat, { text: 'Pong!' }, { quoted: m }));
}
start();
```

---

## 🔐 Auth State Migration

The migration helper copies credentials and Signal records in batches. Keep the source session as a backup and migrate into a separate destination directory or collection.

```javascript
const {
    useMultiFileAuthState,
    migrateAuthState
} = require('@freezeehost/baileys');

async function migrate() {
    const source = await useMultiFileAuthState('./sessions-legacy');
    const destination = await useMultiFileAuthState('./sessions-v7');

    const result = await migrateAuthState({
        from: source.state,
        to: destination.state,
        batchSize: 100,
        skipExisting: true,
        verify: true
    });

    // Persist copied credentials before starting a socket with the destination.
    await destination.saveCreds();

    console.log('Migrated records:', result.counts);
    console.log('Verified:', result.verified);
    console.log('Warnings:', result.warnings);
}
migrate().catch(console.error);
```

Do not delete the source session until the destination has been verified and a separate connection test has succeeded. This helper migrates auth-store records; it does not convert incompatible protocol formats or replace the full upstream Baileys v7 runtime.

---

## 📜 Full Documentation
Silakan cek [GitHub Wiki](https://github.com/FreeZeeHost/Baileys/wiki) atau scroll ke bawah untuk detail teknis lainnya:
- [Basic & Media Messages](#-basic--media-messaging-helpers)
- [Connecting Account](#-connecting-account)
- [Handling Events](#-handling-events)
- [Groups & Privacy](#-groups)
- [Advanced Features](#-advanced)

<br>

<details>
<summary><strong>✉️ Basic & Media Messaging Helpers</strong></summary>

Di bawah ini adalah panduan lengkap cara mengirim berbagai tipe pesan dasar dan media menggunakan socket (`sock` / `conn` / `RyuuBotz`):

### 1. 💬 Pesan Teks (Text Message)
*   **Teks Biasa:**
    ```javascript
    await sock.sendMessage(jid, { text: 'Hello!' });
    ```
*   **Teks dengan Preview Link:**
    ```javascript
    await sock.sendMessage(jid, {
      text: 'Visit https://example.com',
      linkPreview: {
        'canonical-url': 'https://example.com',
        title: 'Example Domain',
        description: 'A demo website',
        jpegThumbnail: fs.readFileSync('preview.jpg') // opsional
      }
    });
    ```
*   **Membalas Pesan (Quoted Reply):**
    ```javascript
    await sock.sendMessage(jid, { text: 'Hello Shiroko!' }, { quoted: message });
    ```

---

### 2. 🖼️ Pesan Gambar (Image Message)
*   **Menggunakan Local Buffer/File:**
    ```javascript
    await sock.sendMessage(jid, { 
      image: fs.readFileSync('shiroko.jpg'),
      caption: 'My wife!',
      mentions: ['1234567890@s.whatsapp.net'] // Tag/mention pengguna
    });
    ```
*   **Menggunakan URL:**
    ```javascript
    await sock.sendMessage(jid, { 
      image: { url: 'https://example.com/shiroko.jpg' },
      caption: 'Ayang nya zass'
    });
    ```

---

### 3. 🎥 Pesan Video (Video Message)
*   **Menggunakan Local File:**
    ```javascript
    await sock.sendMessage(jid, { 
      video: fs.readFileSync('video.mp4'),
      caption: 'Funny clip!'
    });
    ```
*   **Menggunakan URL:**
    ```javascript
    await sock.sendMessage(jid, { 
      video: { url: 'https://example.com/video.mp4' },
      caption: 'Streamed video'
    });
    ```
*   **Pesan Sekali Lihat (View Once):**
    ```javascript
    await sock.sendMessage(jid, {
      video: fs.readFileSync('secret.mp4'),
      viewOnce: true // Pesan otomatis terhapus setelah dibuka
    });
    ```

---

### 4. 🎵 Pesan Audio / Voice Note (Audio & PTT)
*   **Audio Biasa (Musik):**
    ```javascript
    await sock.sendMessage(jid, { 
      audio: fs.readFileSync('audio.mp3'),
      ptt: false // Dikirim sebagai file musik biasa
    });
    ```
*   **Voice Note (Push-to-Talk / PTT):**
    ```javascript
    await sock.sendMessage(jid, { 
      audio: fs.readFileSync('voice.ogg'),
      ptt: true, // Dikirim sebagai Voice Note resmi dengan gelombang suara
      waveform: [0, 1, 0, 1, 0] // Opsional: bentuk gelombang visual
    });
    ```

---

### 5. 👤 Kartu Kontak (Contact Message)
Mengirimkan kartu kontak tunggal dengan format vCard:
```javascript
const vcard = 'BEGIN:VCARD\n'
  + 'VERSION:3.0\n' 
  + 'FN:Jeff Singh\n' // Nama lengkap
  + 'ORG:Ashoka Uni\n' // Organisasi
  + 'TEL;type=CELL;type=VOICE;waid=911234567890:+91 12345 67890\n' // WhatsApp ID + Nomor Telepon
  + 'END:VCARD';

await sock.sendMessage(jid, { 
  contacts: { 
    displayName: 'Your Name', 
    contacts: [{ vcard }] 
  }
});
```

---

### 6. 🔥 Mengirim Stiker (Sticker Message)
Mendukung path file lokal, buffer, maupun URL dengan kustomisasi nama pack stiker:
*   **Menggunakan Path File:**
    ```javascript
    await sock.sendSticker(jid, { 
       sticker: './your/path.webp',
       packname: "FreeZeePack", 
       author: "FreeZeeHost" 
    });
    ```
*   **Menggunakan URL:**
    ```javascript
    await sock.sendSticker(jid, { 
       sticker: { url: "https://your.url.com/image.webp" },
       packname: "FreeZeePack", 
       author: "FreeZeeHost" 
    });
    ```
*   **Menggunakan Buffer:**
    ```javascript
    await sock.sendSticker(jid, { 
       sticker: fs.readFileSync('sticker.webp'),
       packname: "FreeZeePack", 
       author: "FreeZeeHost" 
    });
    ```

> **Dependency opsional:** fitur pembentukan stiker membutuhkan `wa-sticker-formatter`. Pasang bila ingin memakai konversi/kustomisasi stiker:
>
> ```bash
> npm install wa-sticker-formatter
> ```
>
> Library tidak memasang formatter ini secara otomatis; pengiriman buffer/path WebP mentah tetap bisa digunakan melalui jalur fallback.

---

### 7. 💥 Reaksi Pesan (React Message)
Mengirimkan reaksi emoji untuk pesan tertentu:
```javascript
await sock.sendMessage(jid, {
  react: {
    text: '👍', // Kirim string kosong "" untuk menghapus reaksi
    key: message.key
  }
});
```

---

### 8. 📌 Menyematkan & Menyimpan Pesan (Pin & Keep Message)
*   **Menyematkan Pesan (Pin Message):**
    
    | Durasi Semat | Detik |
    | :--- | :--- |
    | 24 Jam | `86400` |
    | 7 Hari | `604800` |
    | 30 Hari | `2592000` |

    ```javascript
    await sock.sendMessage(jid, {
      pin: {
        type: 1, // 1 = Sematkan, 2 = Batal sematkan
        time: 86400, // durasi semat dalam detik
        key: message.key
      }
    });
    ```
*   **Menyimpan Pesan Percakapan Sementara (Keep Message):**
    ```javascript
    await sock.sendMessage(jid, {
      keep: {
        key: message.key,
        type: 1 // 1 = Simpan pesan, 2 = Batal simpan pesan
      }
    });
    ```

---

### 9. 📍 Lokasi (Location Message)
*   **Lokasi Statis:**
    ```javascript
    await sock.sendMessage(jid, {
      location: {
        degreesLatitude: 37.422,
        degreesLongitude: -122.084,
        name: 'Google HQ'
      }
    });
    ```
*   **Lokasi dengan Gambar Pratinjau:**
    ```javascript
    await sock.sendMessage(jid, {
      location: {
        degreesLatitude: 37.422,
        degreesLongitude: -122.084,
        name: 'Google HQ',
        jpegThumbnail: fs.readFileSync('preview.jpg')
      }
    });
    ```
*   **Berbagi Lokasi Terkini (Live Location):**
    ```javascript
    await sock.sendMessage(jid, {
      location: {
        degreesLatitude: 37.422,
        degreesLongitude: -122.084,
        accuracyInMeters: 10
      },
      live: true, // Aktifkan live tracking
      caption: 'Saya di sini!'
    });
    ```

---

### 10. 📞 Panggilan & Acara (Call & Event Message)
*   **Notifikasi Panggilan (Call Message):**
    ```javascript
    await sock.sendMessage(jid, {
      call: {
        name: 'Sesi Diskusi Baru',
        type: 1 // 1 = Panggilan Suara, 2 = Panggilan Video
      }
    });
    ```
*   **Pesan Acara Grup (Event Message):**
    ```javascript
    await sock.sendMessage(jid, {
      event: {
        isCanceled: false, // Set true jika dibatalkan
        name: 'Developer Meetup',
        description: 'Membahas pembaruan Baileys',
        location: {
          degreesLatitude: 0,
          degreesLongitude: 0,
          name: 'Gedung Pertemuan'
        },
        startTime: 1784345000, // Unix timestamp waktu mulai
        endTime: 1784350000, // Unix timestamp waktu selesai
        extraGuestsAllowed: true
      }
    });
    ```

---

### 11. 🛒 Transaksi & Produk (Order & Product Message)
*   **Resi Pesanan Toko (Order Message):**
    ```javascript
    await sock.sendMessage(jid, {
      order: {
        orderId: 'ord_123',
        thumbnail: fs.readFileSync('preview.jpg'),
        itemCount: '1',
        status: 'INQUIRY', // INQUIRY || ACCEPTED || DECLINED
        surface: 'CATALOG',
        message: 'Detail pesanan VPS Anda',
        orderTitle: 'Pesanan VPS Starter',
        sellerJid: '628xxx@s.whatsapp.net',
        token: 'token_here',
        totalAmount1000: '50000000', // Nominal x 1000 (misal Rp 50.000)
        totalCurrencyCode: 'IDR'
      }
    });
    ```
*   **Kartu Jajak Pendapat / Polling (Poll Message):**
    ```javascript
    // Membuat Polling Baru:
    await sock.sendMessage(jid, {
      poll: {
        name: 'Warna favorit Anda?',
        values: ['Merah', 'Biru', 'Hijau'],
        selectableCount: 1 // 1 = Single choice, >1 = Multiple choice
      }
    });

    // Mengirim Snapshot Hasil Polling:
    await sock.sendMessage(jid, {
      pollResult: {
        name: 'Warna favorit Anda?',
        values: [['Merah', 10], ['Biru', 20]] // [Opsi, Jumlah Vote]
      }
    });
    ```
*   **Pesan Detail Produk (Product Message):**
    ```javascript
    await sock.sendMessage(jid, {
      product: {
        productId: 'prod_123',
        title: 'Cool T-Shirt',
        description: 'Bahan katun 100%',
        price: 15000000, // Dalam sen (misal Rp 150.000)
        currencyCode: 'IDR',
        productImage: fs.readFileSync('shirt.jpg')
      }
    });
    ```

---

### 12. 💳 Pembayaran & Indikator (Payment Message)
*   **Pesan Pembayaran / Kirim Uang (Payment Message):**
    ```javascript
    await sock.sendMessage(jid, {
      payment: {
        note: 'Pembayaran VPS bulan ini',
        currency: 'IDR', 
        offset: 0,
        amount: '50000000', // Nominal nominal pembayaran
        expiry: 0,
        from: '628xxx@s.whatsapp.net',
        image: {
          placeholderArgb: "your_background",
          textArgb: "your_text", 
          subtextArgb: "your_subtext"
        }
      }
    });
    ```
*   **Undangan Pembayaran (Payment Invite):**
    ```javascript
    await sock.sendMessage(jid, { 
      paymentInvite: {
        type: 1, // 1 = FBPAY, 2 = NOVI, 3 = UPI
        expiry: 0 
      }   
    });
    ```

---

### 13. 👥 Undangan Admin & Grup (Invite Message)
*   **Undangan Admin Saluran (Channel Admin Invite):**
    ```javascript
    await sock.sendMessage(jid, {
      adminInvite: {
        jid: '172xxx@newsletter',
        name: 'Saluran Update', 
        caption: 'Silakan klik untuk menjadi admin saluran',
        expiration: 86400,
        jpegThumbnail: fs.readFileSync('preview.jpg')
      }
    });
    ```
*   **Undangan Grup Resmi (Group Invite Message):**
    ```javascript
    await sock.sendMessage(jid, {
      groupInvite: {
        jid: '123xxx@g.us',
        name: 'Komunitas Developer', 
        caption: 'Bergabunglah dengan grup resmi kami',
        code: 'xYz3yAtf...', // Kode unik tautan grup
        expiration: 86400,
        jpegThumbnail: fs.readFileSync('preview.jpg')
      }
    });
    ```

---

### 14. 🔢 Minta & Bagikan Nomor Telepon (Phone Number Message)
*   **Minta Nomor Telepon:**
    ```javascript
    await sock.sendMessage(jid, {
      requestPhoneNumber: {}
    });
    ```
*   **Bagikan Nomor Telepon:**
    ```javascript
    await sock.sendMessage(jid, {
      sharePhoneNumber: {}
    });
    ```

---

### 15. ↪️ Balasan Tombol (Reply Button Message)
Mendukung simulasi respons tombol dari pengguna untuk tujuan otomatisasi pengetesan bot:
*   **Balasan Daftar Menu (List Reply):**
    ```javascript
    await sock.sendMessage(jid, {
      buttonReply: {
        title: 'Pilih Menu',
        description: 'Menu Hosting', 
        rowId: 'hosting_vps'
      }, 
      type: 'list'
    });
    ```
*   **Balasan Tombol Biasa (Plain Button Reply):**
    ```javascript
    await sock.sendMessage(jid, {
      buttonReply: {
        displayText: 'Ya', 
        id: 'yes_button'
      }, 
      type: 'plain'
    });
    ```
*   **Balasan Tombol Templat (Template Button Reply):**
    ```javascript
    await sock.sendMessage(jid, {
      buttonReply: {
        displayText: 'Kunjungi Web',
        id: 'visit_web',
        index: 1
      }, 
      type: 'template'
    });
    ```
*   **Balasan Aliran Menu Interaktif (Interactive Flow Button Reply):**
    ```javascript
    await sock.sendMessage(jid, {
      buttonReply: {
        body: 'Menu terpilih', 
        nativeFlows: {
          name: 'menu_options', 
          paramsJson: JSON.stringify({ id: 'opt_1', description: 'VPS Pro' }),
          version: 1
        }
      }, 
      type: 'interactive'
    });
    ```

---

### 16. #️⃣ Sebut Kontak pada Status (Status Mentions Message)
Mengirimkan status cerita dengan menyembunyikan tag/mention kontak tertentu secara native:
```javascript
await sock.sendStatusMentions({
  image: { url: 'https://example.com/image.jpg' }, 
  caption: 'Semoga hari Anda menyenangkan!'
}, ["628xxx@s.whatsapp.net", "628yyyy@s.whatsapp.net"]);
```

---

### 17. 📸 Album Media Native (Album Message)
Mengirimkan gabungan foto dan video dalam satu balon pesan berupa album (grid) WhatsApp secara native:
```javascript
await sock.sendAlbumMessage(jid, [
  { image: { url: 'https://example.com/image1.jpg' }, caption: 'Foto pertama' },
  { image: fs.readFileSync('image2.jpg'), caption: 'Foto kedua' },
  { video: { url: 'https://example.com/video1.mp4' }, caption: 'Video pertama' },
  { video: fs.readFileSync('video2.mp4'), caption: 'Video kedua' }
], { quoted: message, delay: 3000 });
```

---

### 18. 📸 Pesan Interaktif & Aliran Bisnis (Interactive Flows)
Membuat menu interaktif native WhatsApp Business. Jika pesan tidak berfungsi di klien tertentu, hal tersebut karena WhatsApp secara berkala membatasi rendering bebas di luar partner resmi Meta.

#### **A. Toko Interaktif (Shop Flow Message):**
*   **Header Teks:**
    ```javascript
    await sock.sendMessage(jid, {      
      text: 'Silakan kunjungi toko resmi kami di Facebook',
      title: 'Toko FreeZeeHost', 
      subtitle: 'Diskon 50%', 
      footer: '© FreeZeeHost',
      viewOnce: true,
      shop: {
        surface: 1, // 1 | 2 | 3 | 4
        id: 'facebook_store_name'
      }
    });
    ```
*   **Header Media (Gambar/Video/Dokumen):**
    ```javascript
    await sock.sendMessage(jid, { 
      image: { url: 'https://www.example.com/image.jpg' },    
      caption: 'Detail katalog toko kami:',
      title: 'Toko Utama', 
      footer: '© FreeZeeHost',
      shop: {
        surface: 1,
        id: 'facebook_store_name'
      }, 
      hasMediaAttachment: true,
      viewOnce: true
    });
    ```

#### **B. Pesan Korsel (Carousel Message):**
Mengirimkan barisan kartu produk horizontal yang dapat di-scroll (horizontal scrollable):
```javascript
await sock.sendMessage(jid, {
  text: 'Pilihan layanan Cloud kami:',
  title: 'Cloud Services', 
  footer: '© FreeZeeHost',
  cards: [
    {
      image: { url: 'https://www.example.com/vps.jpg' },
      title: 'VPS Hosting',
      body: 'Mulai dari Rp 50.000/bulan',
      footer: 'Kinerja Tinggi',
      buttons: [
        {
          name: 'quick_reply',
          buttonParamsJson: JSON.stringify({ display_text: 'Pesan VPS', id: 'order_vps' })
        },
        {
          name: 'cta_url',
          buttonParamsJson: JSON.stringify({ display_text: 'Buka Web', url: 'https://freezeehost.com' })
        }
      ]
    },
    {
      image: { url: 'https://www.example.com/shared.jpg' },
      title: 'Shared Hosting',
      body: 'Mulai dari Rp 15.000/bulan',
      footer: 'Cocok untuk Pemula',
      buttons: [
        {
          name: 'quick_reply',
          buttonParamsJson: JSON.stringify({ display_text: 'Pesan Hosting', id: 'order_hosting' })
        }
      ]
    }
  ]
});
```

#### **C. Tombol Aliran Native (Native Flow Buttons):**
Tombol fungsional dengan parameter parameter JSON fleksibel:
```javascript
// Header Teks + Tombol Aliran Native
await sock.sendMessage(jid, {
  text: 'Klik tombol di bawah ini untuk beraksi:',
  title: 'Menu Layanan',
  footer: '© FreeZeeHost',
  interactive: native_flow_button
});
```

*Beberapa contoh konfigurasi `native_flow_button`:*

*   **Quick Reply Button:**
    ```javascript
    const native_flow_button = [{
      name: 'quick_reply',
      buttonParamsJson: JSON.stringify({ display_text: 'Quick Reply', id: 'btn_1' })
    }];
    ```
*   **CTA URL Button:**
    ```javascript
    const native_flow_button = [{
      name: 'cta_url',
      buttonParamsJson: JSON.stringify({ display_text: 'Visit Website', url: 'https://google.com' })
    }];
    ```
*   **CTA Copy Code Button:**
    ```javascript
    const native_flow_button = [{
      name: 'cta_copy',
      buttonParamsJson: JSON.stringify({ display_text: 'Salin Kode Kupon', copy_code: 'FREEZEE50' })
    }];
    ```
*   **CTA Call Phone Button:**
    ```javascript
    const native_flow_button = [{
      name: 'cta_call',
      buttonParamsJson: JSON.stringify({ display_text: 'Hubungi Kami', phone_number: '+628123456789' })
    }];
    ```
*   **Formulir/Pilihan Terintegrasi (Galaxy Message):**
    ```javascript
    const native_flow_button = [{
      name: 'galaxy_message',
      buttonParamsJson: JSON.stringify({
        mode: 'published',
        flow_message_version: '3',
        flow_token: '1:1307913409923914:293680f87029',
        flow_id: '1307913409923914',
        flow_cta: 'Isi Formulir',
        flow_action: 'navigate',
        flow_action_payload: {
          screen: 'QUESTION_ONE',
          params: { user_id: '12345', referral: 'ads_campaign' }
        },
        flow_metadata: {
          flow_json_version: '201',
          data_api_protocol: 'v2',
          flow_name: 'Lead Generation',
          data_api_version: 'v2',
          categories: ['Sales']
        }
      })
    }];
    ```
*   **Single Select (Pilihan Menu):**
    ```javascript
    const native_flow_button = [{
      name: 'single_select',
      buttonParamsJson: JSON.stringify({
        title: 'Buka Pilihan',
        sections: [{
          title: 'Menu Utama',
          rows: [
            { header: 'Pilihan 1', title: 'VPS Starter', description: 'RAM 1GB', id: 'vps_1' },
            { header: 'Pilihan 2', title: 'VPS Pro', description: 'RAM 4GB', id: 'vps_2' }
          ]
        }]
      })
    }];
    ```

</details>

<details>
<summary><strong>🔌 Connecting Account Detail</strong></summary>

### 🔗 Connect with QR Code
```javascript
const conn = makeFreeZeeSocket({
  printQRInTerminal: true,
  auth: state
})
```

### 🔢 Connect with Pairing Code
Library akan menangani pendaftaran secara hybrid jika `phoneNumber` disediakan.
```javascript
const conn = makeFreeZeeSocket({
  auth: state,
  phoneNumber: "628xxxxxxxx"
})

conn.ev.on('pairing-code', (code) => {
  console.log("KODE PAIRING ANDA:", code);
});
```
</details>

<details>
<summary><strong>🛠️ Deep Protocol Features (Secret)</strong></summary>

#### 🛠️ Manual Message Resend
Fix error **"Menunggu pesan ini"** secara paksa.
```javascript
await conn.requestResend(m.key);
```

#### 📊 Poll V5 (Support Gambar)
Polling versi terbaru dengan dukungan gambar di pilihan jawaban.
```javascript
await conn.sendPollV5(jid, { name: "Vote!", options: [{ name: "Opsi 1", image: buffer }] });
```

#### 📞 Native Call Logs
Kirim riwayat panggilan native (Missed call, dsb).
```javascript
await conn.sendCallLog(jid, { isVideo: false, outcome: 1 });
```

#### 📦 Sticker Pack (Kirim Sticker Pack)
Kirim paket stiker kustom (sticker pack) berisi koleksi stiker secara native.
```javascript
// Kirim paket stiker kustom (sticker pack) berisi koleksi stiker secara native
await conn.sendStickerPack(jid, {
    name: "FreeZee Baileys Uji Pack",
    publisher: "FreeZeeHost",
    cover: bufferCover, // atau { url: "https://..." }
    stickers: [
        { sticker: bufferSticker1, emojis: ["🔥"] },
        { sticker: bufferSticker2, emojis: ["💡"] }
    ]
});
```
</details>

<details>
<summary><strong>📢 Newsletter Advanced Operations</strong></summary>

Selain membuat dan mengundang follower, Anda sekarang memiliki kontrol penuh terhadap Saluran (Newsletter) secara terprogram:

#### 1. Ikuti & Batal Ikuti Saluran (Follow/Unfollow)
```javascript
// Mengikuti saluran
await conn.newsletter.follow("120363xxx@newsletter");

// Berhenti mengikuti saluran
await conn.newsletter.unfollow("120363xxx@newsletter");
```

#### 2. Bisukan & Bunyikan Saluran (Mute/Unmute)
```javascript
// Membisukan notifikasi saluran
await conn.newsletter.mute("120363xxx@newsletter");

// Menyalakan kembali notifikasi saluran
await conn.newsletter.unmute("120363xxx@newsletter");
```

#### 3. Perbarui Metadata Saluran (Update Metadata)
Mengubah nama dan deskripsi saluran resmi Anda secara instan.
```javascript
await conn.newsletter.update("120363xxx@newsletter", "Nama Baru Saluran", "Deskripsi Baru Saluran");
```

#### 4. Undang Kontak Menjadi Admin Saluran (Invite Admin)
```javascript
await conn.newsletter.inviteAdmin("120363xxx@newsletter", "628xxxxxxxx@s.whatsapp.net");
```
</details>

<details>
<summary><strong>🎁 Unreleased Native & Rich Flow Features</strong></summary>

Kumpulan fitur interaktif native terbaru yang belum dirilis secara resmi tetapi didukung penuh oleh core engine FreeZee:

#### 1. Korsel Pesan Native (Native Message Carousel)
Kirim korsel non-produk (horizontal scroll cards) menggunakan layout pesan bawaan WhatsApp. Setiap kartu dapat memiliki gambar kustom, judul, isi teks, dan kumpulan tombol interaktifnya sendiri!
* **Contoh Penggunaan:**
  ```javascript
  await conn.sendCarousel(jid, [
      {
          title: "Paket Starter",
          body: "Spesifikasi: 1 Core CPU, 1GB RAM",
          image: "./images/starter.jpg", // Bisa buffer, path lokal, atau URL gambar
          buttons: [
              { text: "Pesan Sekarang", id: "order_starter", type: "quick_reply" },
              { text: "Info Detail", url: "https://freezeehost.com/starter", type: "url" }
          ]
      },
      {
          title: "Paket Pro",
          body: "Spesifikasi: 2 Core CPU, 4GB RAM",
          image: "./images/pro.jpg",
          buttons: [
              { text: "Pesan Sekarang", id: "order_pro", type: "quick_reply" }
          ]
      }
  ], { text: "Silakan geser untuk memilih paket VPS terbaik kami:" });
  ```

#### 2. Tabel Interaktif Native (Native Flow Table)
Kirim tabel interaktif dengan format kolom dan baris yang rapi secara terstruktur.
```javascript
await conn.msg.nativeTable(jid, "Judul Tabel", [
    { cells: ["Kolom A", "Kolom B"] },
    { cells: ["Baris 1", "Baris 2"] }
]);
```

#### 3. Undangan Panggilan Terjadwal (Scheduled Call)
```javascript
await conn.msg.scheduleCall(jid, {
    callType: 1, // 1 = Voice, 2 = Video
    title: "Sesi Diskusi Coding",
    scheduledTimestampMs: Math.floor(Date.now() / 1000) + 3600
});
```

#### 4. Balas dengan Komentar (Reply Comment)
Mengomentari status atau pesan secara native.
```javascript
// Kirim komentar pada pesan target
await conn.sendComment(jid, "Teks komentar", targetMessageKey);
```

#### 5. Meneruskan Pesan Utuh (Forward Message)
Meneruskan pesan dari cache atau merekonstruksi pesan secara utuh ke kontak/grup lain.
```javascript
await conn.sendMessage(targetJid, { forward: messageObject });
```

#### 6. Respon Pertanyaan & Kuis (Reply Question)
Mengirimkan jawaban atas pesan jenis pertanyaan/kuis interaktif.
```javascript
// Mengirimkan jawaban kuis/pertanyaan
await conn.replyQuestion(jid, "Jawaban pertanyaan", targetMessageKey);
```

#### 7. Kutip & Interaksi Status Broadcast (Status Actions)
```javascript
// Mengutip status seseorang secara langsung
await conn.msg.quoteStatus(jid, {
    key: { remoteJid: "status@broadcast", id: "status_id", participant: "628xxx@s.whatsapp.net" },
    message: { conversation: "Status Uji" }
});

// Interaksi stiker ke status
await conn.msg.interactStatusSticker(jid, {
    statusJid: "status@broadcast",
    stickerHash: "sha256_hash_stiker",
    interactionType: 1
});

// Menjawab pertanyaan status broadcast secara langsung
await conn.sendStatusQuestion("Jawaban Anda");
```

#### 8. Notifikasi Sinkronisasi & Bundel Chat (History Notice & Chat Bundle)
```javascript
// Mengirim notifikasi sinkronisasi riwayat pesan
await conn.msg.sendHistoryNotice(jid, { metadata: { syncType: 1 } });

// Mengirim bundel cadangan riwayat chat
await conn.msg.sendChatBundle(jid, {
    bundleName: "Riwayat Chat Backup",
    mimetype: "application/octet-stream",
    fileLength: 100
});
```

#### 9. Reaksi Terenkripsi & Snapshot Hasil Polling
```javascript
// Mengirim reaksi emoji terenkripsi (Encrypted Reaction)
await conn.msg.sendEncReaction(jid, {
    targetMessageKey: targetKey,
    encPayload: bufferPayload,
    encIv: bufferIv
});

// Mengirim snapshot hasil akhir polling (Poll Result)
await conn.sendPollResult(jid, {
    pollJid: jid,
    pollName: "Bahasa terfavorit?",
    pollValues: ["JavaScript", "Python"],
    votes: [
        { optionName: "JavaScript", voteCount: 10 },
        { optionName: "Python", voteCount: 5 }
    ]
});
```

#### 10. Survei Dalam Obrolan (In-Thread Survey)
Mengirim pesan ajakan survei (In-Thread Survey) interaktif bawaan WhatsApp yang akan membuka kuesioner pilihan ganda saat diklik oleh pengguna.
```javascript
// Menggunakan koneksi langsung (conn)
await conn.sendSurvey(jid, {
    surveyTitle: "Survei Kepuasan",
    invitationHeaderText: "Bantu Kami Meningkatkan Layanan",
    invitationBodyText: "Silakan berikan masukan Anda melalui survei singkat ini.",
    invitationCtaText: "Mulai Survei",
    questions: [
        {
            questionId: "q1",
            questionText: "Bagaimana kualitas pelayanan kami?",
            questionOptions: [
                { stringValue: "1", numericValue: 1, textTranslated: "Sangat Buruk" },
                { stringValue: "2", numericValue: 2, textTranslated: "Cukup" },
                { stringValue: "3", numericValue: 3, textTranslated: "Sangat Baik" }
            ]
        }
    ]
});
```

#### 11. Circular Video Notes (Push-To-Video / Video Note)
Mengirim pesan video bulat instan yang langsung diputar otomatis secara circular di obrolan penerima.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyVideoNote("./video.mp4");
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendVideoNote(jid, "./video.mp4");
    ```

#### 12. Jajak Pendapat Bergambar (Image Polls)
Mengirim jajak pendapat (poll) interaktif bawaan WhatsApp di mana setiap opsi pilihan dapat menyertakan gambar.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyImagePoll("Pilih desain kaos favoritmu:", [
        { text: "Desain Hitam", image: "./black_shirt.png" },
        { text: "Desain Putih", image: "./white_shirt.png" }
    ]);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendImagePoll(jid, "Pilih desain kaos favoritmu:", [
        { text: "Desain Hitam", image: "./black_shirt.png" },
        { text: "Desain Putih", image: "./white_shirt.png" }
    ]);
    ```

#### 13. Reschedule Panggilan Terjadwal (Scheduled Call Edit)
Mengubah detail atau membatalkan panggilan suara/video terjadwal di grup WhatsApp.
*   **Contoh Kode via Socket `conn`:**
    // editType: 1 = Batal/Cancel, 2 = Ubah/Modify
    ```javascript
    await conn.editScheduledCall(jid, originalCallMessageKey, "Ulang: Meeting Proyek", Date.now() + 3600000, 2, 1);
    ```

#### 14. Stiker Vektor Animasi (Lottie Stickers)
Mengirim stiker animasi berbasis vektor menggunakan format file Lottie secara native.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyLottieSticker("./sticker.tgs");
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendLottieSticker(jid, "./sticker.tgs");
    ```

#### 15. Acara Grup Interaktif (Group Event)
Membuat/mengirim pesan undangan acara grup (Group Event) secara terstruktur di mana anggota grup bisa memberikan tanggapan (RSVP).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyGroupEvent({
        name: "Developer Meetup 2026",
        description: "Temu santai developer membahas teknologi terbaru Meta AI.",
        startTime: Math.floor(Date.now() / 1000) + 86400, // Besok
        endTime: Math.floor(Date.now() / 1000) + 90000,
        extraGuestsAllowed: true
    });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendGroupEvent(jid, {
        name: "Developer Meetup 2026",
        description: "Temu santai developer membahas teknologi terbaru Meta AI.",
        startTime: Math.floor(Date.now() / 1000) + 86400,
        endTime: Math.floor(Date.now() / 1000) + 90000,
        extraGuestsAllowed: true
    });
    ```

#### 16. Album Media Native (Native Media Album)
Mengelompokkan pengiriman gambar dan video ke dalam satu album native di WhatsApp menggunakan fitur `MessageAssociation`.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyAlbum([
        { image: "./foto1.jpg", caption: "Caption Foto 1" },
        { image: "./foto2.png", caption: "Caption Foto 2" },
        { video: "./video.mp4", caption: "Caption Video" }
    ]);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendAlbum(jid, [
        { image: "./foto1.jpg", caption: "Caption Foto 1" },
        { image: "./foto2.png", caption: "Caption Foto 2" },
        { video: "./video.mp4", caption: "Caption Video" }
    ]);
    ```

#### 17. Sematkan Pesan (Pin/Unpin Message)
Menyematkan (pin) atau melepas sematan (unpin) pesan di dalam obrolan chat.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    // Menyematkan pesan selama 24 jam (pilihan detik: 86400, 259200, 604800)
    await m.pin(86400);

    // Melepas sematan pesan
    await m.unpin();
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    // Menyematkan pesan target
    await conn.pinMessage(jid, targetMessageKey, 86400);

    // Melepas sematan pesan target
    await conn.unpinMessage(jid, targetMessageKey);
    ```

#### 18. Simpan Pesan Percakapan Sementara (Keep/UndoKeep Message)
Menyimpan (keep) atau membatalkan penyimpanan (undo keep) pesan di dalam obrolan chat yang menggunakan fitur pesan sementara (disappearing messages) agar pesan tersebut tidak hilang otomatis.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    // Menyimpan pesan
    await m.keep();

    // Membatalkan penyimpanan pesan
    await m.undoKeep();
    ```
    // Menyimpan pesan target (keepType: 1 = Keep, 2 = Undo Keep)
    await conn.keepMessage(jid, targetMessageKey, 1);
    ```

#### 19. Kuis Interaktif (Quiz Poll)
Membuat polling interaktif bertipe kuis (Quiz) di mana WhatsApp akan memvalidasi jawaban yang benar secara native.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    // Membuat kuis dengan jawaban benar pada indeks ke-1 ("Jakarta")
    await m.replyQuizPoll("Apa ibukota Indonesia?", ["Surabaya", "Jakarta", "Bandung"], 1);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendQuizPoll(jid, "Apa ibukota Indonesia?", ["Surabaya", "Jakarta", "Bandung"], 1);
    ```

#### 20. Ringkasan Hasil Polling (Poll Result Snapshot)
Mengirimkan pesan ringkasan native berisi rekap hasil pemungutan suara/polling beserta jumlah suara masing-masing opsi.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    // Mengirim rekap hasil polling
    await m.replyPollResultSnapshot("Hasil Polling Makan Siang", {
        "Nasi Goreng": 12,
        "Bakso": 8,
        "Mie Ayam": 4
    });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendPollResultSnapshot(jid, "Hasil Polling Makan Siang", [
        { optionName: "Nasi Goreng", optionVoteCount: 12 },
        { optionName: "Bakso", optionVoteCount: 8 }
    ]);
    ```

#### 21. Undangan Admin Saluran (Newsletter Admin Invite)
Mengirim pesan undangan secara native kepada pengguna lain untuk menjadi admin/pengelola saluran (newsletter) WhatsApp Anda.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyNewsletterAdminInvite({
        newsletterJid: "120363024893892@newsletter",
        newsletterName: "FreeZeeHost Updates",
        caption: "Bantu kelola saluran kami."
    });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendNewsletterAdminInvite(jid, {
        newsletterJid: "120363024893892@newsletter",
        newsletterName: "FreeZeeHost Updates",
        caption: "Silakan terima undangan untuk mengelola saluran ini."
    });
    ```

#### 22. Musik pada Status (Status Music Story)
Mengirim pembaruan status (story) teks yang dilengkapi dengan metadata lagu/musik native agar tampil interaktif seperti cerita Instagram.
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendStatusMusic("Lagu favorit hari ini!", {
        title: "Kupu-Kupu",
        authorName: "Tiara Andini",
        songId: "music_id_12345",
        artistAttribution: "Tiara Andini",
        isExplicit: false
    });
    ```

#### 23. Status via Kacamata Pintar Wearable (RLAttribution Status Story)
Membuat status WhatsApp yang seolah-olah diposting langsung dari perangkat kacamata pintar Meta (Ray-Ban Meta / Oakley Meta / Hypernova).
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    // Pilihan tipe kacamata: 'RAY_BAN_META_GLASSES', 'OAKLEY_META_GLASSES', 'HYPERNOVA_GLASSES'
    await conn.sendStatusWearable("Dilihat dari kacamata pintar saya 😎", "RAY_BAN_META_GLASSES");
    ```

#### 24. Status Khusus Teman Dekat (Close Friends Status Story)
Membagikan status cerita hanya kepada daftar Teman Dekat (Close Friends) Anda menggunakan metadata target pemirsa native.
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    // Kirim status teks khusus Close Friends
    await conn.sendStatusCloseFriends("Hanya untuk teman-teman terdekat!");

    // Atau kirim status media khusus Close Friends
    await conn.sendStatusCloseFriends({
        image: { url: "https://catbox.moe/example.jpg" },
        caption: "Rahasia kita aja ya!"
    });
    ```

#### 25. Notifikasi Status Reshare & Add Yours (Status Notification)
Mengirimkan pesan notifikasi secara native kepada pengguna ketika Anda membagikan ulang (reshare) cerita status mereka atau menanggapi stiker "Add Yours".
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    // Kirim notifikasi reshare (notificationType: 2)
    await m.replyStatusNotification(originalMessageKey, 2);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendStatusNotification(jid, responseMessageKey, originalMessageKey, 2);
    ```

#### 26. Sebut Kontak di Status (Status Mention)
Menyebut (mention) pengguna di dalam pembaruan status cerita WhatsApp Anda dengan mengutip status asli di dalam pesan chat pribadi secara native.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyStatusMention(quotedStatusMessage);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendStatusMention(jid, quotedStatusMessage);
    ```

#### 27. Interaksi Stiker Status (Status Sticker Interaction)
Mengirim pesan interaksi native (seperti memberikan reaksi stiker) pada stiker interaktif cerita status pengguna lain.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyStatusStickerInteraction("sticker_key_abc", 1);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendStatusStickerInteraction(jid, statusMessageKey, "sticker_key_abc", 1);
    ```

#### 28. Jawab Pertanyaan Status (Status Question Answer)
Mengirim pesan tanggapan/jawaban secara native atas stiker pertanyaan ("Question Sticker") yang diposting pada status pengguna lain.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyStatusQuestionAnswer("Jawaban saya adalah Bandung!");
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendStatusQuestionAnswer(jid, questionMessageKey, "Jawaban saya adalah Bandung!");
    ```

#### 29. Kutip Status di Obrolan (Status Quoted Message)
Mengutip pembaruan status cerita WhatsApp orang lain secara native di dalam obrolan chat pribadi dengan opsi menyertakan teks & gambar mini (thumbnail).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyStatusQuotedMessage("Ini status yang kamu buat kemarin kan?", 1, jpegBuffer);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendStatusQuotedMessage(jid, "Kutipan status Anda", originalStatusMessageKey, 1, jpegBuffer);
    ```

#### 30. Minta Pembayaran (Payment Request)
Mengirimkan permintaan pembayaran secara native kepada pengguna lain dengan mata uang dan waktu kedaluwarsa kustom (mendukung ekosistem WA Pay).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    // Meminta pembayaran sebesar Rp 50.000 dengan mata uang IDR
    await m.replyPaymentRequest(50000, "IDR");
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendPaymentRequest(jid, 50000, "IDR", 86400);
    ```

#### 31. Tolak Permintaan Pembayaran (Decline Payment Request)
Menolak permintaan pembayaran yang dikirimkan oleh pengguna lain secara native.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyDeclinePaymentRequest();
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.declinePaymentRequest(jid, requestPaymentMessageKey);
    ```

#### 32. Batalkan Permintaan Pembayaran (Cancel Payment Request)
Membatalkan permintaan pembayaran yang telah Anda kirimkan kepada pengguna lain secara native.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyCancelPaymentRequest();
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.cancelPaymentRequest(jid, requestPaymentMessageKey);
    ```

#### 33. Undangan Grup Native (Group Invite Message)
Mengirim pesan undangan masuk grup secara native dengan kode undangan, nama grup, teks deskripsi, dan gambar mini (thumbnail) grup.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyGroupInvite("invite_code_abc", "120363024893892@g.us", "FreeZeeHost Developers", "Mari bergabung!");
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendGroupInvite(jid, "invite_code_abc", "120363024893892@g.us", "FreeZeeHost Developers", "Mari bergabung!", 259200, thumbnailBuffer);
    ```

#### 34. Minta Nomor Telepon (Request Phone Number)
Mengirim pesan khusus secara native kepada pengguna di chat pribadi untuk meminta persetujuan membagikan nomor telepon mereka (sangat berguna untuk bot kampanye/bisnis).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyRequestPhoneNumber();
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.requestPhoneNumber(jid);
    ```

#### 35. Pesan Penahan Ruang Native (Placeholder Message)
Mengirimkan pesan penahan ruang (placeholder message) native (seperti menyembunyikan detail perangkat terhubung).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    // Mengirim placeholder tipe 0 (MASK_LINKED_DEVICES)
    await m.replyPlaceholder(0);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendPlaceholder(jid, 0);
    ```

#### 36. Respon Event Terenkripsi (Encrypted Event Response RSVP)
Mengirim respon/kehadiran (RSVP) ke event grup secara terenkripsi.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyEncEventResponse(eventMessageKey, { encPayload, encIv });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendEncEventResponse(jid, eventMessageKey, { encPayload, encIv });
    ```

#### 37. Komentar Terenkripsi (Encrypted Comment)
Mengirim komentar terenkripsi untuk postingan saluran (channel) atau utas (thread) grup.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyEncComment(targetMessageKey, { encPayload, encIv });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendEncComment(jid, targetMessageKey, { encPayload, encIv });
    ```

#### 38. Pesan Rahasia Terenkripsi (Secret Encrypted Message)
Mengirim payload pesan rahasia terenkripsi (seperti suntingan event atau suntingan pesan kustom).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replySecretEncrypted(targetMessageKey, 1, { encPayload, encIv });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendSecretEncrypted(jid, targetMessageKey, 1, { encPayload, encIv });
    ```

#### 39. Polling Native V4 (V4 Poll)
Mengirimkan polling interaktif versi 4 yang mendukung enkripsi dan struktur meta yang lebih baru.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyPollV4({ name: "Pilih?", options: [...] });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendPollV4(jid, { name: "Pilih?", options: [...] });
    ```

#### 40. Snapshot Hasil Polling V3 (V3 Poll Result Snapshot)
Mengirim ringkasan/snapshot hasil polling menggunakan versi V3.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyPollResultSnapshotV3("Hasil Polling Sesi 1", { "Pilihan A": 5, "Pilihan B": 10 });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendPollResultSnapshotV3(jid, "Hasil Polling Sesi 1", { "Pilihan A": 5, "Pilihan B": 10 });
    ```

#### 41. Undangan Pengikut Newsletter V2 (Newsletter Follower Invite V2)
Mengirim undangan pengikut newsletter menggunakan versi V2 (newsletterFollowerInviteMessageV2).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyNewsletterFollowerInvite({ newsletterJid: "120363024893892@newsletter", newsletterName: "FreeZee Channel" });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendNewsletterFollowerInvite(jid, { newsletterJid: "120363024893892@newsletter", newsletterName: "FreeZee Channel" });
    ```

#### 42. Stiker Buatan AI (AI Sticker)
Mengirimkan stiker yang ditandai secara resmi oleh WhatsApp sebagai stiker buatan AI (AI-generated Sticker) menggunakan flag `isAiSticker: true` di dalam `stickerMessage`.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyAiSticker(pathOrBuffer);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendAiSticker(jid, pathOrBuffer);
    ```

#### 43. Sesi Panggilan Siaran (Broadcast Call - BCall)
Mengirim pesan indikator sesi panggilan siaran (broadcast call) secara native.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyBCall({ sessionId: "bcall_123", mediaType: 2, caption: "Mari gabung panggilan video!" });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.bcall(jid, { sessionId: "bcall_123", mediaType: 2, caption: "Mari gabung panggilan video!" });
    ```

#### 44. Undangan Layanan Pembayaran (Payment Invite)
Mengirimkan pesan undangan pendaftaran layanan pembayaran WhatsApp Pay secara native.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyPaymentInvite(1); // 1: FBPAY, 2: NOVI, 3: UPI
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendPaymentInvite(jid, 1);
    ```

#### 45. Sinkronisasi Stiker Klien (Client Sticker Sync)
Mengirim pesan permintaan sinkronisasi koleksi stiker ke perangkat Anda sendiri.
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.syncStickers([Buffer.from("file_hash_here", "hex")]);
    ```

#### 46. Faktur Pembayaran Native (Invoice Message)
Mengirimkan pesan tagihan/faktur (Invoice Message) resmi yang rapi dan terstruktur secara native.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyInvoice({
        title: "VPS Hosting",
        description: "Tagihan Bulanan Server VPS",
        priceAmount1000: 150000 * 1000,
        currencyCode: "IDR",
        mimetype: "image/jpeg"
    });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendInvoice(jid, {
        title: "VPS Hosting",
        description: "Tagihan Bulanan Server VPS",
        priceAmount1000: 150000 * 1000,
        currencyCode: "IDR",
        mimetype: "image/jpeg"
    });
    ```

#### 47. Resi Pesanan Toko (Order Message)
Mengirimkan pesan ringkasan pesanan pembelian (Order Message) barang/jasa secara native.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyOrder({
        orderId: "ord_9921",
        title: "VPS Premium",
        description: "CPU 4 Core, RAM 8GB",
        priceAmount1000: 250000 * 1000,
        currencyCode: "IDR",
        mimetype: "image/jpeg",
        orderTitle: "VPS Premium",
        sellerJid: conn.user.id
    });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendOrder(jid, {
        orderId: "ord_9921",
        title: "VPS Premium",
        description: "CPU 4 Core, RAM 8GB",
        priceAmount1000: 250000 * 1000,
        currencyCode: "IDR",
        mimetype: "image/jpeg",
        orderTitle: "VPS Premium",
        sellerJid: conn.user.id
    });
    ```

#### 48. Menu Pilihan Interaktif (Interactive List Select)
Mengirim pesan menu daftar pilihan (list select) interaktif menggunakan komponen native flow WhatsApp.
*   **Contoh Kode Penggunaan (Dengan Gambar Header):**
    ```javascript
    await conn.sendList(jid, null, "Silakan pilih salah satu opsi di bawah:", "Footer Info", "Buka Menu", [
        {
            title: "Layanan Cloud",
            rows: [
                { title: "VPS Hosting", description: "VPS Linux SSD murah", id: "cloud_vps" },
                { title: "Shared Hosting", description: "Hosting murah cPanel", id: "cloud_shared" }
            ]
        }
    ], {
        image: { url: "https://files.catbox.moe/example.jpg" } // Mendukung image, video, document, atau location
    });
    ```

#### 49. Tombol Interaktif Native (Interactive Quick Reply Buttons)
Mengirim pesan dengan tombol pilihan cepat (Quick Reply Buttons) native.
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendMessage(jid, {
        text: "Pilih salah satu tombol di bawah:",
        footer: "Kemudahan Layanan",
        buttons: [
            { buttonId: "btn_yes", buttonText: { displayText: "Ya, Tentu" }, type: 1 },
            { buttonId: "btn_no", buttonText: { displayText: "Tidak" }, type: 1 }
        ]
    });
    ```

#### 50. Mengirim Raw Proto Messages (Meta AI & Custom Proto)
Untuk menggunakan tipe pesan baru dari schema protobuf yang belum memiliki helper/wrapper bawaan (seperti pemanggilan Meta AI `botInvokeMessage`, `botTaskMessage`, dll), Anda dapat mengirimkannya secara mentah (raw) menggunakan format schema `FutureProofMessage` bawaan:
* **Contoh Memanggil Meta AI (Bot Invoke):**
  ```javascript
  await conn.sendMessage(jid, {
      botInvokeMessage: {
          message: {
              conversation: "Halo Meta AI, tolong carikan resep nasi goreng."
          }
      }
  });
  ```
* **Contoh Mengirim Bot Task:**
  ```javascript
  await conn.sendMessage(jid, {
      botTaskMessage: {
          message: {
              conversation: "Tugas: Analisis sentimen chat grup."
          }
      }
  });
  ```

#### 51. Tombol Interaktif Native Baru (Interactive Buttons / Native Flow Buttons)
Mengirim tombol interaktif modern WhatsApp (Quick Reply, URL click, Call, dan **Request Location**) secara native. Format ini lebih aman dari deteksi ban dibandingkan dengan format `buttonsMessage` lama yang sudah deprecated. Anda juga bisa menyertakan **Header Peta (Map Header)** atau **Gambar Kustom** di atas tombol tersebut!
* **Contoh Tombol Share Location (Minta Lokasi Pengguna):**
  ```javascript
  await conn.sendInteractiveButtons(jid, "Minta Lokasi", "Silakan ketuk tombol di bawah untuk membagikan lokasi Anda:", "Lokasi Anda aman", [
      { type: "location" } // Otomatis merender tombol "Kirim Lokasi" bawaan WA
  ]);
  ```
* **Contoh Menggunakan Header Peta + Tombol Opsi:**
  ```javascript
  await conn.sendInteractiveButtons(jid, null, "Silakan kunjungi lokasi kami atau hubungi kami:", "FreeZeeHost Office", [
      { text: "Buka Website", url: "https://freezeehost.com", type: "url" },
      { text: "Hubungi Kantor", phoneNumber: "+628xxxxxxxx", type: "call" }
  ], {
      location: {
          latitude: -6.200000,
          longitude: 106.816666,
          name: "Kantor FreeZeeHost Jakarta",
          address: "Jl. Sudirman No. 12, Jakarta Pusat"
      }
  });
  ```
* **Contoh Menggunakan Header Gambar Kustom (Pengganti `externalAdReply`):**
  ```javascript
  await conn.sendInteractiveButtons(jid, null, "Ini adalah isi pesan dengan tombol dan gambar kustom di atasnya:", "FreeZeeHost Premium", [
      { text: "Daftar Akun", id: "menu_register", type: "quick_reply" },
      { text: "Lihat Paket", id: "menu_packages", type: "quick_reply" }
  ], {
      image: { url: "https://files.catbox.moe/example.jpg" } // Atau buffer, atau path file lokal
  });
  ```

#### 52. Memanggil Meta AI (Bot Invoke & Bot Task Helpers)
Fungsi pembungkus resmi untuk memicu asisten Meta AI bawaan di WhatsApp secara langsung:
* **Contoh Penggunaan:**
  ```javascript
  await conn.sendBotInvoke(jid, "Halo Meta AI, tolong jelaskan apa itu black hole secara singkat.");
  await conn.sendBotTask(jid, "Tugas: Tulis kode Hello World di Python.");
  ```

#### 53. Teruskan Pesan Seolah dari Saluran (Channel Forward Spoofing)
Fitur promosi / branding untuk mengirimkan pesan yang seolah-olah diteruskan secara resmi dari saluran (channel/newsletter) WhatsApp tertentu:
* **Contoh Penggunaan:**
  ```javascript
  await conn.sendChannelForward(
      jid, 
      "Dapatkan promo hosting gratis di saluran kami!", 
      "120363024893892@newsletter", 
      "FreeZeeHost Updates Channel"
  );
  ```

#### 54. Menyukai / React Status Orang Lain (Like Status Story)
Mendukung pengiriman tanggapan/reaksi suka secara native ke pembaruan status cerita WhatsApp orang lain:
* **Contoh Penggunaan:**
  ```javascript
  await conn.likeStatus(statusMessageKey, "❤️"); // default emoji adalah ❤️, bisa diganti emoji lain
  ```

#### 55. Manajemen Daftar Chat Instan (Chat List Management)
Fungsi kenyamanan langsung untuk memodifikasi, merapikan, dan menyematkan chat di daftar obrolan WhatsApp bot secara terprogram:
```javascript
// 1. Sematkan / Lepas Sematan Chat (Pin/Unpin Chat)
await conn.pinChat(jid, true); // true = Pin, false = Unpin

// 2. Arsipkan / Batal Arsipkan Chat (Archive/Unarchive Chat)
await conn.archiveChat(jid, true); // true = Arsipkan, false = Keluarkan dari arsip

// 3. Bisukan / Bunyikan Chat (Mute/Unmute Chat)
await conn.muteChat(jid, 8 * 3600 * 1000); // Mute selama 8 jam (dalam milidetik)
await conn.unmuteChat(jid); // Bunyikan kembali

// 4. Tandai sebagai Sudah Dibaca / Belum Dibaca
await conn.markChatAsRead(jid, true); // true = Tandai dibaca, false = Belum dibaca
```

#### 56. Kirim Toko, Koleksi, Katalog & Daftar Produk (E-Commerce Storefront)
Mengirimkan kartu interaktif native untuk Toko (Shop), Koleksi Katalog (Collection), Katalog Individu (Catalog), dan Daftar Multi-Produk (Product List) secara langsung:
* **Mengirim Kartu Toko (Shop Storefront):**
  ```javascript
  await conn.sendShopMessage(jid, "shop_id_12345", "WA", "Judul Toko", "Kunjungi toko kami!", "Footer");
  ```
* **Mengirim Kartu Koleksi Katalog (Catalog Collection):**
  ```javascript
  await conn.sendCollectionMessage(jid, "business_jid@s.whatsapp.net", "collection_id_9981", "Judul Koleksi", "Lihat koleksi produk terbaru kami:", "Footer");
  ```
* **Mengirim Katalog Bisnis (Send Catalog):**
  Mengirim katalog bisnis lengkap dengan judul, deskripsi, dan gambar sampul secara native:
  ```javascript
  await conn.sendCatalog(jid, businessOwnerJid, "Judul Katalog", "Deskripsi lengkap katalog produk kami", "./images/cover.jpg");
  // Atau balas instan via objek pesan m:
  await m.replyCatalog(businessOwnerJid, "Judul Katalog", "Deskripsi katalog", "./images/cover.jpg");
  ```
* **Mengirim Daftar Produk Multi-Kategori (Send Product List):**
  Mengirim daftar produk dengan bagian/seksi terpisah untuk navigasi belanja yang mudah:
  ```javascript
  const sections = [
      {
          title: "Paket VPS",
          products: [
              { productId: "vps_starter" },
              { productId: "vps_pro" }
          ]
      },
      {
          title: "Paket Hosting",
          products: [
              { productId: "hosting_basic" }
          ]
      }
  ];
  await conn.sendProductList(jid, "Daftar Produk Kami", "Pilih produk favorit Anda di bawah ini:", "Footer Teks", "Lihat Produk", sections, businessOwnerJid);
  // Atau balas instan via objek pesan m:
  await m.replyProductList("Daftar Produk", "Silakan pilih:", "Footer", "Tombol", sections, businessOwnerJid);
  ```

#### 57. Kirim Bukti Pembayaran / Struk Transaksi (Payment Receipt Message)
Mengirimkan kartu notifikasi bukti pembayaran (Send Payment Message) secara resmi ke obrolan pengguna:
* **Contoh Penggunaan:**
  ```javascript
  await conn.sendPaymentReceipt(jid, 150000, "IDR", "Pembayaran VPS Starter berhasil!");
  ```

#### 58. Kirim Pesan Terusan AI / Bot (Bot Forwarded Message)
Membungkus dan mengirimkan pesan dengan menyertakan tag / penanda resmi "Forwarded from AI" atau "Diteruskan dari Bot" secara native:
* **Contoh Penggunaan:**
  ```javascript
  // Membungkus pesan teks sederhana
  await conn.sendBotForwardedMessage(jid, "Halo, ini adalah balasan pintar dari asisten AI.");
  
  // Membungkus format pesan yang lebih kompleks
  await conn.sendBotForwardedMessage(jid, {
      extendedTextMessage: {
          text: "Pesan ini memiliki header khusus terusan bot."
      }
  });
  ```

#### 59. Kirim Gambar Sampul Acara Grup (Event Cover Image Message)
Menambahkan atau memperbarui gambar sampul (cover image) untuk pesan acara/event grup secara terprogram:
* **Contoh Penggunaan:**
  ```javascript
  await conn.sendEventCoverImage(jid, eventMessageKey, "./images/event_banner.jpg");
  ```

#### 60. Sebutkan / Mention Grup di Status & Chat (Group Mentioned Message)
Mengirimkan informasi penyebutan grup (Group Mentioned) secara native pada status cerita atau obrolan:
* **Contoh Penggunaan:**
  ```javascript
  await conn.sendGroupMentionedMessage(jid, "120363024893892@g.us", "Grup FreeZeeHost resmi disebutkan!");
  ```

#### 61. Pertanyaan & Balasan Pertanyaan (Question & Question Reply Messages)
Mengirimkan pesan tipe `questionMessage` atau `questionReplyMessage` (balasan pertanyaan) secara native yang dibungkus dalam format `FutureProofMessage`.
* **Contoh Mengirim Pertanyaan (Question Message):**
  ```javascript
  // Menggunakan socket (conn)
  await conn.sendQuestion(jid, "Bagaimana pendapat Anda tentang teknologi Meta AI?");

  // Menggunakan objek pesan (m)
  await m.sendQuestion("Bagaimana pendapat Anda tentang teknologi Meta AI?");
  ```
* **Contoh Mengirim Balasan Pertanyaan (Question Reply Message):**
  ```javascript
  // Menggunakan socket (conn)
  await conn.sendQuestionReply(jid, "Balasan atas pertanyaan survei Anda.");

  // Menggunakan objek pesan (m)
  await m.sendQuestionReply("Balasan atas pertanyaan survei Anda.");
  ```
</details>

<details>
<summary><strong>🔧 System & Optimization Features</strong></summary>

Fitur manajemen sistem, memori, dan penyamaran agen bot:

#### 1. Pengaturan Ghost Mode & VIP List
```javascript
conn.ghostMode = true; // Aktifkan tanpa mengirim laporan baca otomatis

// Tambahkan kontak agar tetap menerima centang biru dari Anda
conn.setVIP("628xxxxxxxx@s.whatsapp.net", true);
```

#### 2. Anti-Delete (Retrieve Deleted Message)
Menyimpan cache pesan secara otomatis sehingga Anda dapat mengambil pesan asli yang telah dihapus oleh pengirim.
```javascript
// Dapatkan objek pesan asli yang dihapus oleh pengirim
const originalMessage = conn.getDeletedMessage(jid, messageId);
```

#### 3. Auto-Typing & Auto-VN (Simulasi Ketikan & Rekaman VN Realistis)
Secara otomatis memicu status "sedang mengetik..." (composing) sebelum mengirim pesan teks, atau "sedang merekam audio..." (recording) sebelum mengirim Voice Note.

##### **Global Toggle (Otomatis):**
```javascript
// Aktifkan auto-typing global untuk seluruh pesan teks
conn.autoTyping = true;

// Aktifkan auto-record (auto-vn) global untuk seluruh pesan audio
conn.autoRecord = true;
```

##### **Ad-Hoc / Opsi Pengiriman:**
Anda dapat mengaktifkan simulasi mengetik/merekam secara spesifik pada panggilan `sendMessage` dengan durasi kustom (milidetik):
```javascript
// Kirim pesan dengan simulasi mengetik selama 2 detik
await conn.sendMessage(jid, { text: "Halo!" }, { simulateTyping: 2000 });

// Kirim VN dengan simulasi merekam selama 3 detik
await conn.sendMessage(jid, { audio: { url: "..." }, ptt: true }, { simulateRecording: 3000 });
```

##### **Fungsi Helper Socket:**
```javascript
// Simulasikan status mengetik selama durasi tertentu (default 1000ms) tanpa mengirim pesan
await conn.simulateTyping(jid, 2000);

// Simulasikan status merekam audio selama durasi tertentu (default 1500ms) tanpa mengirim pesan
await conn.simulateRecording(jid, 3000);
```

#### 4. Model Penyamaran Browser Perangkat (Persona Identity)
Ubah platform perangkat WhatsApp Web Anda (IOS, Android, Windows, macOS, WearOS, Portal) secara instan.
```javascript
// Opsi: 'ios', 'android', 'windows', 'macos', 'portal', 'wearos'
conn.setPersona('ios'); 
```

#### 5. Prefetch Plugin (Turbo-Loader)
Prapemanasan cache file javascript pada folder plugin agar eksekusi perintah bot lebih instan.
```javascript
const result = await conn.prefetchPlugins("./plugins");
console.log(`Prefetch selesai dalam ${result.duration}ms untuk ${result.count} plugin.`);
```

#### 6. Auto-Optimize Memory
Mengosongkan cache store pesan yang tidak terpakai dan memicu Garbage Collector untuk menghemat RAM VPS.
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    conn.autoOptimize();
    ```

#### 7. Stiker "Add Yours" Status Interaktif
Mengirimkan status/cerita (story) dengan stiker interaktif "Add Yours" secara native.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyStatusAddYours("Tunjukkan foto kucingmu!");
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendStatusAddYours("Tunjukkan foto kucingmu!");
    ```

#### 8. Pesan Status Grup & Group Status V2 / Group Status Mention
Mengirimkan status/cerita yang ditargetkan untuk audiens grup tertentu secara native.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyStatusGroupStatus("Halo semua anggota grup!");
    await m.replyStatusGroupStatusV2("Halo semua anggota grup (V2)!");
    await m.replyStatusGroupMention("Halo @120363024893892@g.us!");
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendStatusGroupStatus("Halo semua anggota grup!");
    await conn.sendStatusGroupStatusV2("Halo semua anggota grup (V2)!");
    await conn.sendStatusGroupMention("Halo @120363024893892@g.us!");
    ```

#### 8. Pesan Anak Terasosiasi (Associated Child Message)
Mengirimkan pesan anak terasosiasi (associated child message) yang terhubung ke pesan status.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyAssociatedChild("Balasan pesan status ini.");
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendAssociatedChild(jid, "Balasan pesan status ini.");
    ```
</details>

<details>
<summary><strong>🎨 Meta AI Style Messages (Visual Layout)</strong></summary>

Gunakan API ini untuk merender visual pesan interaktif Meta AI yang elegan dan modern secara native pada client WhatsApp. 

Sekarang Anda bisa menggunakan **Message Helper (smsg)** langsung melalui objek pesan `m` (seperti `m.aiTable`, `m.aiCode`, dll.) yang otomatis menargetkan room chat dan membalas pesan secara instan (quoted message) tanpa perlu mendefinisikan `jid`/`options` secara manual.

---

### 1. 📊 AI Table (Tabel Formatted Meta AI)
Mengirimkan tabel terformat yang rapi dengan kolom dan baris tebal/normal.
*   **Penjelasan Parameter:**
    - `title` (Tipe: `String` / `Array`): Judul tabel yang ditampilkan di bagian atas. Jika Anda langsung memasukkan Array, maka judul otomatis menggunakan teks `"Table"`, dan Array tersebut diproses sebagai baris pertama (kolom header).
    - `...args` (Tipe: `Array`): Baris-baris tabel berikutnya. Setiap baris diwakili oleh Array berisi nilai kolom (`["Kolom1", "Kolom2"]`). Baris pertama otomatis dicetak tebal sebagai header tabel.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    // Membuat tabel dengan judul kustom:
    await m.aiTable(
        "Daftar Harga Bot",
        ["Paket", "Harga", "Fitur Utama"],
        ["Basic", "Gratis", "Auto-Reply Standar"],
        ["Pro", "Rp 50.000", "Semua Fitur Meta AI"]
    );

    // Membuat tabel langsung tanpa menuliskan judul kustom:
    await m.aiTable(
        ["Nama", "Jabatan", "Lokasi"],
        ["Alice", "Developer", "Jakarta"],
        ["Bob", "Designer", "Bandung"]
    );
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiTable(
        jid, 
        "Laporan Penjualan", 
        ["Bulan", "Omset"], 
        ["Januari", "10 Juta"], 
        ["Februari", "15 Juta"]
    );
    ```

---

### 2. 💻 AI Code (Blok Kode Pemrograman)
Mengirimkan blok kode pemrograman dengan syntax highlighting yang rapi.
*   **Penjelasan Parameter:**
    - `language` (Tipe: `String`): Nama bahasa pemrograman untuk pewarnaan sintaks (contoh: `'javascript'`, `'python'`, `'cpp'`, `'html'`, `'css'`). Jika Anda melewatkan parameter ini dan langsung mengisinya dengan isi kode, sistem otomatis menggunakan format bahasa `'javascript'`.
    - `code` (Tipe: `String`): Isi kode/script pemrograman lengkap yang ingin dikirimkan.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    // Mengirim kode JavaScript tanpa harus menuliskan nama bahasa pemrograman:
    await m.aiCode('const sum = (a, b) => a + b;\nconsole.log(sum(5, 10));');

    // Mengirim kode Python dengan menentukan bahasa pemrograman secara spesifik:
    await m.aiCode('python', 'def greet(name):\n    print(f"Hello, {name}!")\n\ngreet("FreeZee")');
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiCode(jid, 'javascript', 'console.log("Hello World");');
    ```

---

### 3. 🎬 AI Reels (Instagram/Facebook Reels Preview)
Mengirimkan daftar reels video vertikal horizontal-scrollable yang dapat diputar secara native lengkap dengan thumbnail dan nama pembuat.
*   **Penjelasan Parameter:**
    - `mainText` (Tipe: `String`): Deskripsi pesan utama yang tampil di atas barisan reels.
    - `...args` (Tipe: `Object` / `Array`): Objek-objek video reels. Setiap objek wajib memiliki struktur:
        - `title` (Tipe: `String`): Nama atau judul video reels.
        - `description` (Tipe: `String`): Deskripsi singkat isi video.
        - `videoUrl` (Tipe: `String`): Link URL langsung ke file video MP4.
        - `thumbnailUrl` (Tipe: `String`): Link URL gambar cover/preview video.
        - `profileIconUrl` (Tipe: `String`): Link URL foto profil pembuat video.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiReels(
        "Rekomendasi video hari ini:",
        {
            title: "Belajar JavaScript 60 Detik",
            description: "Belajar arrow function dengan mudah.",
            videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
            thumbnailUrl: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97",
            profileIconUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde"
        }
    );
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiReels(jid, "Tonton video berikut:", [
        {
            title: "Tutorial Node.js",
            description: "Membuat bot WhatsApp dari nol.",
            videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
            thumbnailUrl: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97",
            profileIconUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde"
        }
    ]);
    ```

---

### 4. 🖼️ AI Grid (Grid Kolase Gambar)
Mengirimkan kolase gambar interaktif estetik yang menampung banyak gambar dalam satu layout rapi secara native (seperti hasil generasi foto Meta AI).
*   **Penjelasan Parameter:**
    - `...args` (Tipe: `String` / `Array`): Daftar link URL gambar yang ingin dimasukkan ke dalam kolase grid.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiGridImage(
        "https://images.unsplash.com/photo-1506744038136-46273834b3fb",
        "https://images.unsplash.com/photo-1511576661531-b34d7da5d0bb"
    );
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiGridImage(jid, [
        "https://images.unsplash.com/photo-1506744038136-46273834b3fb",
        "https://images.unsplash.com/photo-1511576661531-b34d7da5d0bb"
    ]);
    ```

---

### 5. 📎 AI Inline Image (Gambar Inline dengan Teks)
Mengirimkan gambar yang terintegrasi secara inline dengan deskripsi teks di bawahnya beserta link tautan eksternal yang dapat diklik.
*   **Penjelasan Parameter:**
    - `imageUrl` (Tipe: `String`): Link URL file gambar utama yang ingin ditampilkan.
    - `text` (Tipe: `String`): Teks caption atau deskripsi di bawah gambar.
    - `alignment` (Tipe: `Number`): Posisinya rata teks (`0` untuk kiri/leading, `1` untuk kanan/trailing, `2` untuk tengah/center).
    - `tapLink` (Tipe: `String`): Link URL eksternal yang akan otomatis dibuka saat user menekan gambar tersebut.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiInlineImage(
        "https://images.unsplash.com/photo-1451187580459-43490279c0fa", 
        "Jelajahi teknologi hosting super cepat FreeZeeHost.", 
        0, 
        "https://freezeehost.com"
    );
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiInlineImage(
        jid, 
        "https://images.unsplash.com/photo-1451187580459-43490279c0fa", 
        "Jelajahi teknologi kami.", 
        0, 
        "https://freezeehost.com"
    );
    ```

---

### 6. 🔄 AI Dynamic Image (Gambar Dinamis / GIF)
Mengirimkan gambar bergerak atau GIF dinamis dengan opsi jumlah putaran putar otomatis.
*   **Penjelasan Parameter:**
    - `url` (Tipe: `String`): Link URL file gambar/GIF bergerak.
    - `isGif` (Tipe: `Boolean`): Nilai `true` jika ingin diputar sebagai video GIF/looping animasi bergerak, atau `false` untuk gambar biasa.
    - `loopCount` (Tipe: `Number`): Jumlah perulangan putaran animasi. Isi dengan nilai `0` untuk putaran tanpa batas waktu (infinite loop).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiDynamic("https://media.giphy.com/media/3o7qE1YN7aBOFPRw8E/giphy.gif", true, 0);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiDynamic(jid, "https://media.giphy.com/media/3o7qE1YN7aBOFPRw8E/giphy.gif", true, 0);
    ```

---

### 7. 📐 AI Latex (Rumus Matematika LaTeX)
Mengirimkan teks pengantar beserta rendering format rumus matematika LaTeX yang rumit dengan hasil visual rapi secara native.
*   **Penjelasan Parameter:**
    - `text` (Tipe: `String`): Kalimat pembuka atau pengantar sebelum rumus matematika.
    - `...args` (Tipe: `String`): Baris-baris ekspresi rumus matematika menggunakan sintaks penulisan LaTeX (contoh: `"E = m c^2"`).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiLatex(
        "Berikut adalah rumus fisika dan kalkulus dasar:",
        "E = m c^2",
        "\\int_{a}^{b} x^2 \\, dx = \\frac{b^3 - a^3}{3}"
    );
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiLatex(jid, "Rumus kuadratik:", ["x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}"]);
    ```

---

### 8. 🗺️ AI Map (Anotasi Peta Interaktif)
Mengirimkan peta navigasi interaktif lengkap dengan penanda titik koordinat kustom (pin map) beserta judul dan deskripsi detail lokasi tersebut.
*   **Penjelasan Parameter:**
    - `lat` (Tipe: `Number`): Koordinat garis lintang (latitude) pusat peta.
    - `lng` (Tipe: `Number`): Koordinat garis bujur (longitude) pusat peta.
    - `annotations` (Tipe: `Array`): Daftar objek pin penanda lokasi pada peta. Setiap objek pin wajib memiliki data:
        - `latitude` (Tipe: `Number`): Koordinat lintang pin tersebut.
        - `longitude` (Tipe: `Number`): Koordinat bujur pin tersebut.
        - `title` (Tipe: `String`): Judul nama lokasi pin penanda.
        - `body` (Tipe: `String`): Deskripsi singkat mengenai lokasi pin tersebut.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiMap(-6.2088, 106.8456, [
        { 
            latitude: -6.2088, 
            longitude: 106.8456, 
            title: "Monas Jakarta", 
            body: "Pusat Monumen Nasional Indonesia" 
        }
    ]);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiMap(jid, -6.2088, 106.8456, [
        { 
            latitude: -6.2088, 
            longitude: 106.8456, 
            title: "Monas", 
            body: "Monumen Nasional" 
        }
    ]);
    ```

---

### 9. 🧠 AI Thinking / Reasoning Steps (Langkah Berpikir)
Menampilkan animasi status progress berjalan "Sedang berpikir..." beserta detail langkah log pemrosesan penalaran internal (seperti model o1/DeepSeek) dalam chat balon secara realtime.
*   **Penjelasan Parameter:**
    - `description` (Tipe: `String`): Teks keterangan utama yang ditampilkan di atas proses berpikir.
    - `...args` (Tipe: `String` / `Object`): Langkah-langkah progress pemrosesan. Anda dapat memasukkan data berupa string teks langkah secara berurutan. Langkah terakhir akan otomatis dianggap sebagai langkah aktif yang sedang dikerjakan.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiThinking(
        "Menganalisis permintaan Anda...",
        "Memeriksa parameter input",
        "Mencari data di server pusat",
        "Menyusun visual tabel respons"
    );
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiThinking(jid, "Sedang menghitung nilai matematika...", [
        "Membaca angka input",
        "Mengevaluasi operasi perkalian",
        "Menyelesaikan hasil akhir"
    ]);
    ```

---

### 10. 🏷️ AI Model Branding
Menempelkan tanda/logo branding model kecerdasan buatan resmi secara estetik di bagian bawah gelembung balon pesan respons.
*   **Penjelasan Parameter:**
    - `text` (Tipe: `String`): Isi teks pesan utama.
    - `modelType` (Tipe: `Number`): Tipe layout/logo branding (contoh: gunakan angka `1` atau `2` untuk variasi visual logo AI yang berbeda).
    - `modelName` (Tipe: `String`): Nama model kecerdasan buatan yang ingin dicantumkan (contoh: `'Llama 3.2 Instruct'`).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiModel(
        "Hasil analisis server menunjukkan kestabilan server optimal.", 
        2, 
        "Llama 3.1 Pro"
    );
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiModel(jid, "Hasil kompilasi selesai.", 1, "Meta AI CodeLlama");
    ```

---

### 11. 💡 AI Prompts (Saran Prompt Interaktif / Chips)
Menampilkan deretan tombol kecil saran teks cepat (quick chips) di bawah balon respons untuk membantu memudahkan interaksi chat berikutnya bagi pengguna.
*   **Penjelasan Parameter:**
    - `text` (Tipe: `String`): Kalimat tanya atau arahan di atas tombol saran prompt.
    - `...args` (Tipe: `String`): Judul teks tombol-tombol saran prompt yang ingin ditampilkan (contoh: `"Fitur Bot"`, `"Daftar Layanan"`).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiPrompts(
        "Ada hal lain yang ingin Anda ketahui?",
        "Tunjukkan harga paket",
        "Cara sewa bot",
        "Hubungi Admin"
    );
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiPrompts(jid, "Pilih bantuan:", ["Cek Kuota", "Ganti Bahasa"]);
    ```

</details>

<details>
<summary><strong>🤖 Meta AI Advanced Protocol Features</strong></summary>

Gunakan fitur protokol tingkat lanjut untuk mensimulasikan fungsionalitas cerdas Meta AI yang mendalam (seperti sistem ingatan fakta, manajemen kuota, integrasi sumber pencarian web, tombol feedback jempol, hingga carousel produk).

Sekarang Anda bisa menggunakan **Message Helper (smsg)** langsung melalui objek pesan `m` (seperti `m.aiMemory`, `m.aiQuota`, dll.) yang otomatis menargetkan room chat dan membalas pesan secara instan (quoted message) tanpa perlu mendefinisikan `jid`/`options` secara manual.

---

### 1. 🧠 AI Memory (Ingatan Jangka Panjang)
Kirim fakta yang ingin Anda simpan atau hapus secara resmi dari data memori AI tentang user bersangkutan.
*   **Penjelasan Parameter:**
    - `text` (Tipe: `String`): Pesan utama yang dikirim bersamaan dengan pembaruan memori.
    - `addedFacts` (Tipe: `Array`): Daftar string fakta baru yang ingin disimpan ke memori user.
    - `removedFacts` (Tipe: `Array`): Daftar string fakta lama yang ingin dihapus dari memori user.
    - `disclaimer` (Tipe: `String`): Keterangan disclaimer kecil di bagian paling bawah.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiMemory(
        "Sistem berhasil memperbarui ingatan profil Anda!",
        ["User menyukai pemrograman Node.js", "User berlangganan paket Premium VPS"],
        ["User menggunakan hosting gratisan"],
        "Ingatan disimpan secara lokal untuk meningkatkan kecerdasan respons."
    );
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiMemory(
        jid,
        "Memori diperbarui.",
        ["User tinggal di Jakarta"],
        [],
        "Memori AI aktif."
    );
    ```

---

### 2. 📊 AI Quota (Indikator Kuota Fitur)
Menampilkan sisa kuota penggunaan fitur bot AI untuk pengguna saat ini.
*   **Penjelasan Parameter:**
    - `text` (Tipe: `String`): Pesan peringatan kuota kepada pengguna.
    - `remainingQuota` (Tipe: `Number`): Jumlah angka sisa kuota pemakaian fitur yang masih dimiliki pengguna.
    - `expirationSecs` (Tipe: `Number`): Waktu hitung mundur kapan kuota akan pulih kembali (dalam satuan detik).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiQuota(
        "Anda telah menggunakan sebagian besar batas pembuatan gambar harian Anda.", 
        5, 
        86400
    );
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiQuota(jid, "Batas kuota harian:", 10, 3600);
    ```

---

### 3. 🎨 AI Imagine Metadata (Tipe Generator Gambar)
Menandai pesan dengan metadata tipe operasi generator gambar kecerdasan buatan.
*   **Penjelasan Parameter:**
    - `text` (Tipe: `String`): Pesan konfirmasi/keterangan gambar.
    - `imagineType` (Tipe: `Number`): Angka tipe operasi generator gambar (`1` untuk IMAGINE standar, `2` untuk MEMU/Avatar kustom, `3` untuk FLASH/real-time generation, `4` untuk EDIT/modifikasi gambar).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiImagineMetadata("Sistem sedang memproses avatar real-time Anda...", 3);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiImagineMetadata(jid, "Membuat gambar baru...", 1);
    ```

---

### 4. 🧭 AI Progress & Reasoning (Langkah Berpikir Lanjut)
Mengirimkan status progres tugas berjalan yang komprehensif lengkap dengan penanda tipe langkah (penalaran/pencarian web).
*   **Penjelasan Parameter:**
    - `description` (Tipe: `String`): Judul umum status progres.
    - `steps` (Tipe: `Array`): Daftar objek detail langkah pekerjaan. Setiap objek langkah memiliki struktur data:
        - `title` (Tipe: `String`): Judul langkah progres.
        - `body` (Tipe: `String`): Deskripsi detail mengenai langkah tersebut.
        - `status` (Tipe: `Number`): Status penyelesaian langkah (`1` untuk direncanakan/planned, `2` untuk sedang diproses/executing, `3` untuk selesai/finished).
        - `isReasoning` (Tipe: `Boolean`): Nilai `true` jika langkah ini merupakan penalaran berpikir internal.
        - `isEnhancedSearch` (Tipe: `Boolean`): Nilai `true` jika langkah ini melibatkan pencarian data secara eksternal (search web).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiProgress(
        "Menjalankan Pemindaian Server...",
        [
            { title: "Verifikasi API Key", body: "Memeriksa kecocokan kunci keamanan...", status: 3, isReasoning: true },
            { title: "Koneksi Database", body: "Membangun jembatan data...", status: 2, isEnhancedSearch: false },
            { title: "Kirim Hasil Laporan", status: 1 }
        ]
    );
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiProgress(jid, "Proses bot:", [
        { title: "Inisialisasi", body: "Memuat modul pendukung...", status: 3 }
    ]);
    ```

---

### 5. 🌐 AI Search Sources (Tombol Kutipan / Sumber)
Menyematkan referensi sumber tepercaya dari hasil pencarian web mesin pencari Google/Bing di bagian bawah balon pesan.
*   **Penjelasan Parameter:**
    - `text` (Tipe: `String`): Isi teks jawaban pesan utama.
    - `sources` (Tipe: `Array`): Daftar objek referensi website pencarian. Setiap objek sumber wajib berisi data:
        - `provider` (Tipe: `Number`): Angka penanda penyedia mesin pencari (`1` untuk Bing, `2` untuk Google).
        - `title` (Tipe: `String`): Judul halaman web/artikel sumber referensi.
        - `url` (Tipe: `String`): Alamat link website sumber referensi yang dapat diklik langsung.
        - `query` (Tipe: `String`): Kata kunci pencarian yang digunakan untuk menemukan referensi tersebut.
        - `citationNumber` (Tipe: `Number`): Angka urutan nomor sitasi kutipan.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiSources(
        "Berikut adalah dokumentasi referensi mengenai WhatsApp API:",
        [
            { 
                provider: 2, 
                title: "GitHub Baileys Library", 
                url: "https://github.com/WhiskeySockets/Baileys", 
                query: "baileys whatsapp node.js", 
                citationNumber: 1 
            },
            { 
                provider: 1, 
                title: "Dokumentasi Resmi Meta API", 
                url: "https://developers.facebook.com/docs/whatsapp", 
                query: "whatsapp cloud api developer guide", 
                citationNumber: 2 
            }
        ]
    );
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiSources(jid, "Sumber informasi:", [
        { provider: 2, title: "Google", url: "https://google.com", query: "test", citationNumber: 1 }
    ]);
    ```

---

### 6. 👍👎 AI Feedback (Tombol Penilaian Respons)
Mengirimkan rating penilaian umpan balik (jempol ke atas/bawah) terhadap pesan tertentu sebelumnya untuk optimalisasi kualitas obrolan.
*   **Penjelasan Parameter:**
    - `key` (Tipe: `Object`): Kunci pengenal unik dari pesan target yang ingin dinilai (`{ remoteJid, id, fromMe }`).
    - `positive` (Tipe: `Boolean`): Nilai `true` jika memberikan jempol ke atas (menyukai respons), atau `false` untuk jempol ke bawah (kurang menyukai respons).
    - `text` (Tipe: `String`): Kalimat penjelasan keluhan kustom jika memberikan rating negatif (opsional).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    // Memberi penilaian jempol ke atas pada pesan terakhir:
    const targetKey = m.quoted ? m.quoted.key : m.key;
    await m.aiFeedback(targetKey, true);

    // Memberi penilaian jempol ke bawah disertai alasan keluhan:
    await m.aiFeedback(targetKey, false, "Respons yang diberikan keluar dari konteks pertanyaan.");
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiFeedback(jid, targetKey, true);
    ```

---

### 7. 📣 AI Message Origin (Pemicu Mandiri AI)
Mengirimkan pesan dengan label metadata khusus yang menandakan pesan tersebut dipicu atas inisiatif mandiri oleh AI (*AI-initiated*).
*   **Penjelasan Parameter:**
    - `text` (Tipe: `String`): Isi teks pesan yang dikirimkan.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.aiMessageOrigin("Halo! Saya mendeteksi ketidakaktifan obrolan, apakah ada yang bisa saya bantu kembali?");
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiMessageOrigin(jid, "Pemberitahuan terjadwal otomatis dari AI.");
    ```

---

### 8. 🛍️ Product Carousel (Carousel Produk)
Mengirimkan kartu carousel produk yang dapat digeser secara horizontal lengkap dengan nama produk, deskripsi, harga, tautan pembelian, foto produk, serta tombol aksi quick reply di setiap kartu produk.
*   **Penjelasan Parameter:**
    - `products` (Tipe: `Array`): Daftar objek informasi kartu produk. Setiap kartu produk wajib berisi data:
        - `productId` (Tipe: `String`): ID pengenal unik produk.
        - `title` (Tipe: `String`): Nama produk.
        - `description` (Tipe: `String`): Penjelasan singkat produk.
        - `price` (Tipe: `Number`): Nominal harga produk (dalam angka utuh, contoh: `25000` untuk Rp 25.000).
        - `image` (Tipe: `String`): Link URL gambar visual produk.
        - `url` (Tipe: `String`): Link URL halaman pembelian produk.
        - `body` (Tipe: `String`): Teks keterangan promo/layanan tambahan di bawah deskripsi kartu produk.
        - `buttons` (Tipe: `Array`): Tombol aksi di bawah kartu produk. Berisi objek `{ name: "quick_reply", params: { display_text: "Label Tombol", id: "action_id" } }`.
    - `options` (Tipe: `Object`): Pilihan opsi konfigurasi tambahan seperti deskripsi teks utama carousel (`text`) dan footer carousel (`footer`).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.productCarousel([
        {
            productId: "kopi_01",
            title: "Espresso Coffee Blend",
            description: "Kopi robusta espresso berkualitas tinggi.",
            price: 25000,
            image: "https://images.unsplash.com/photo-1510972527409-cca19de31749",
            url: "https://toko.com/kopi-espresso",
            body: "Diskon Hemat Pagi Hari",
            buttons: [{ name: "quick_reply", params: { display_text: "Pesan Sekarang", id: "pesan_espresso" } }]
        },
        {
            productId: "teh_02",
            title: "Matcha Latte Premium",
            description: "Teh matcha hijau murni dari Jepang.",
            price: 30000,
            image: "https://images.unsplash.com/photo-1536256263959-770b48d82b0a",
            url: "https://toko.com/matcha-latte",
            body: "Terlaris Pekan Ini",
            buttons: [{ name: "quick_reply", params: { display_text: "Pesan Sekarang", id: "pesan_matcha" } }]
        }
    ], { text: "Silakan pilih menu minuman terbaik kami di bawah ini:" });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.productCarousel(jid, productsList, { text: "Daftar produk kami:" });
    ```

---

### 9. ⏰ AI Reminder (Pengingat Pesan Meta AI)
Mengirimkan pesan penunjuk pengingat berbasis Meta AI untuk membuat, mengedit, atau menjadwalkan notifikasi asisten AI.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    // Memasang pengingat sekali (frequency: 1) untuk 1 jam ke depan
    await m.replyAIReminder("Mulai meeting evaluasi", Date.now() + 3600000, 1);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendAIReminder(jid, "Ingatkan untuk minum obat", Date.now() + 7200000, 1);
    ```

---

### 10. 🕵️ Incognito AI Chat (AI Chat Penyamaran)
Memulai obrolan penyamaran (*incognito*) dengan Meta AI di mana riwayat obrolan tidak disimpan di model memori AI.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyIncognito("Tanyakan sesuatu secara privat...");
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiIncognito(jid, "Tanyakan sesuatu secara privat...");
    ```

---

### 11. 🔄 AI Regenerate Response (Membuat Ulang Balasan AI)
Mengirimkan perintah metadata untuk meminta Meta AI membuat ulang atau meregenerasi balasan terakhirnya.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyRegenerate(lastMessageKey, Date.now());
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiRegenerate(jid, lastMessageKey, Date.now());
    ```

---

### 12. 🛡️ AI Session Transparency (Transparansi Sesi AI)
Mengirim pesan transparansi enkripsi dan informasi kepatuhan privasi untuk sesi Meta AI.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyTransparency("Teks penjelasan keselamatan", "Teks penolakan privasi", "hca_id_123", 1);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiTransparency(jid, "Teks penjelasan keselamatan", "Teks penolakan privasi", "hca_id_123", 1);
    ```

---

### 13. 🎂 AI Age Collection (Koleksi Umur AI)
Mengirimkan metadata verifikasi kelayakan umur pengguna untuk mengakses filter konten aman dari AI.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyAgeCollection("Memproses kelayakan umur...", true, false, 0);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiAgeCollection(jid, "Memproses kelayakan umur...", true, false, 0);
    ```

---

### 14. 🔑 AI Signature Verification (Verifikasi Tanda Tangan AI)
Mengirimkan metadata bukti tanda tangan verifikasi dari server Meta AI untuk memvalidasi keaslian respons obrolan.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyVerification("Verifikasi pesan...", proofsArray);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiVerification(jid, "Verifikasi pesan...", proofsArray);
    ```

---

### 15. 📊 AI Unified Response SBS Mutation (Mutasi Respon Terpadu AI)
Mengubah/memutasi balasan terpadu Meta AI untuk perbandingan respons side-by-side (SBS) atau detail media berkualitas tinggi.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.replyUnifiedResponse("Memuat perbandingan respons...", "primary_response_id_123", false, mediaDetailsList);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiUnifiedResponse(jid, "Membuat perbandingan respons...", "primary_response_id_123", false, mediaDetailsList);
    ```

---

### 16. 🆔 AI Session Metadata (Sesi Obrolan AI)
Mensimulasikan metadata sesi obrolan Meta AI yang aktif.
*   **Contoh Kode via `m`:**
    ```javascript
    await m.replySession("Lanjutkan sesi...", "session_12345", 1);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiSession(jid, "Lanjutkan sesi...", "session_12345", 1);
    ```

---

### 17. ⚡ AI Capabilities (Kemampuan Fitur AI)
Menyatakan daftar kapabilitas fitur yang didukung oleh bot AI.
*   **Contoh Kode via `m`:**
    ```javascript
    await m.replyCapabilities("Fitur aktif:", [1, 2]);
    ```

---

### 18. 🏷️ AI Rendering Keywords (Kunci Pintasan AI)
Menyematkan pintasan kata kunci dengan prompt tertentu untuk render cepat di klien WhatsApp penerima.
*   **Contoh Kode via `m`:**
    ```javascript
    await m.replyRendering("Coba ketik kata kunci berikut:", [{ value: "bantuan", associatedPrompts: ["Bantuan bot", "Menu utama"] }]);
    ```

---

### 19. 📊 AI Metrics Tracking (Metrik Penggunaan AI)
Mengirimkan data metrik tujuan (destination) obrolan AI.
*   **Contoh Kode via `m`:**
    ```javascript
    await m.replyMetrics("Metrik terkirim.", "destination_id_123", 1, 2);
    ```

---

### 20. 📦 AI Conversation Context (Konteks Percakapan AI)
Mengirim data buffer/teks mentah konteks percakapan bot AI.
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiConversationContext(jid, "Teks utama", "bytes_konteks_mentah");
    ```

---

### 21. 🎫 AI Bot Response ID (ID Respons Bot)
Menandai pesan respon bot AI dengan ID respon spesifik.
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiBotResponseId(jid, "Jawaban bot", "response_id_999");
    ```

---

### 22. 👤 AI Persona Switcher (Pengubah Persona Bot)
Menandai pesan dari persona bot AI tertentu dan JID pengguna pengundang.
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiPersona(jid, "Pesan dari Asisten virtual", "persona_asisten", invokerJid);
    ```

---

### 23. 📜 AI Disclaimer & Timezone (Disclaimer & Zona Waktu)
Menyematkan disclaimer hukum pesan AI di bagian bawah balon chat beserta zona waktu.
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.aiDisclaimer(jid, "Teks balasan AI...", "Pesan ini otomatis dibuat oleh sistem AI.", "Asia/Jakarta");
    ```
</details>

<details>
<summary><strong>🎨 Interactive Media & General Protocol Features</strong></summary>

Di bawah ini adalah penjelasan API untuk fitur-fitur interaktif umum non-AI:

---

### 1. 🎨 Interactive Media Annotations (Clickable Stickers)
Mengirimkan gambar atau video dengan stiker interaktif overlay yang bisa diklik (Tautan Website, Peta Lokasi, Saluran Newsletter).
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.sendMediaWithAnnotations("image", buffer, [
        {
            action: {
                type: 'link',
                data: { title: "Buka Website", url: "https://freezeehost.com" }
            }
        }
    ]);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendMediaWithAnnotations(
        jid, 
        "image", 
        buffer, 
        [
            {
                action: {
                    type: 'location',
                    data: { latitude: -6.2088, longitude: 106.8456, name: "Monas Jakarta" }
                }
            }
        ]
    );
    ```

---

### 2. 🛑 Limit Sharing Message (Pembatasan Berbagi Chat)
Mengirimkan sinyal pembatasan berbagi untuk obrolan/grup tertentu.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.sendLimitSharing(true, 1, true);
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendLimitSharing(jid, true, 1, true);
    ```

---

### 3. 🗳️ Poll Creation V2 & V3 (Polling Model Baru)
Membuat polling baru menggunakan versi protokol V2 atau V3.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.sendPollV2({ name: "Pilih Menu?", options: ["Sate", "Soto"] });
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendPollV3(jid, { name: "Pilih?", options: ["A", "B"], selectableOptionsCount: 1 });
    ```

---

### 4. ⏳ Disappearing Message Setting (Mode Pesan Sementara)
Mengubah durasi mode pesan sementara (ephemeral/disappearing messages) untuk ruang obrolan tertentu.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.setDisappearingMode(86400); // Set ke 24 jam (dalam detik)
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.setDisappearingMode(jid, 0); // Matikan mode pesan sementara
    ```

---

### 5. 🔤 Styled Text Message (Pesan Teks Berwarna & Font)
Mengirimkan pesan teks dengan kustomisasi jenis font, warna teks, dan warna latar belakang balon obrolan.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.sendStyledText("Halo Dunia!", 9, "#FFFFFF", "#FF0000"); // Font 9 (Exo2), teks putih, latar merah
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.sendStyledText(jid, "Teks Kustom", 2, "#000000", "#00FF00"); // Font 2 (Script), teks hitam, latar hijau
    ```

---

### 6. 📝 Edit Message (Mengedit Pesan Teks)
Mengedit pesan teks yang telah dikirim sebelumnya menggunakan referensi MessageKey.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.edit("Teks yang sudah diedit!"); // Mengedit pesan ini sendiri (m)
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.editMessage(jid, key, "Teks baru hasil edit");
    ```

---

### 7. 🔒 Status Privacy Setting (Pengaturan Privasi Cerita Status)
Mengubah siapa saja yang berhak melihat cerita status (Status/Stories) WhatsApp Anda menggunakan SyncAction secara native.
*   **Contoh Kode via Socket `conn` / `m`:**
    ```javascript
    // Mode: 0 = ALLOW_LIST, 1 = DENY_LIST, 2 = CONTACTS, 3 = CLOSE_FRIENDS
    await conn.setStatusPrivacy(0, ["628123456789@s.whatsapp.net", "628987654321@s.whatsapp.net"]);
    ```

---

### 8. 🔇 Mute Status Update (Membisukan Pembaruan Status Teman)
Membisukan (mute) atau membunyikan kembali (unmute) pembaruan cerita status dari teman/kontak.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.muteStatus(true); // Membisukan status update dari pengirim pesan ini
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.muteStatus(jid, false); // Unmute status update dari JID target
    ```

---

### 9. ⭐ Favorites Contact Setting (Menandai Kontak Favorit)
Menandai kontak atau ruang obrolan tertentu sebagai favorit secara native dalam data sinkronisasi tab navigasi.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.setFavorite(true); // Jadikan pengirim pesan ini sebagai kontak favorit
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.setFavorite(jid, false); // Hapus kontak dari daftar favorit
    ```

---

### 10. 🔒 Chat Lock (Kunci Ruang Obrolan)
Mengunci atau membuka kunci ruang obrolan tertentu menggunakan sync database Chat Lock secara terenkripsi.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.lockChat(true); // Kunci chat saat ini
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.lockChat(jid, false); // Buka kunci chat target
    ```

---

### 11. 📝 Chat Note / Memo Obrolan (Catatan Khusus Ruang Obrolan)
Membuat, memperbarui, atau menghapus catatan memo internal pada obrolan tertentu. Catatan ini tersinkronisasi antar perangkat companion secara native.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.editChatNote("Ingat untuk menanyakan tugas besok!");
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.editChatNote(jid, "Catatan penting untuk chat ini", false); // false = tidak dihapus
    ```

---

### 12. 🌐 Account Locale Setting (Pengaturan Bahasa / Lokasi Akun)
Mengubah bahasa atau pengaturan lokal akun WhatsApp secara tersinkronisasi.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.setLocale("id_ID"); // Ubah lokal akun ke Indonesia
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.setLocale("en_US"); // Ubah lokal akun ke Inggris (AS)
    ```

---

### 13. 📂 Auto Unarchive Chats (Batalkan Arsip Chat Otomatis)
Mengatur preferensi apakah obrolan yang diarsipkan akan otomatis dikembalikan ke daftar chat utama jika ada pesan masuk.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.setUnarchiveChats(true); // Aktifkan batalkan arsip otomatis
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.setUnarchiveChats(false); // Matikan batalkan arsip otomatis
    ```

---

### 14. ⏰ Time Format Preference (Pengaturan Format Waktu 24 Jam)
Mengubah pengaturan format waktu (24 jam atau 12 jam) pada obrolan dan log WhatsApp.
*   **Contoh Kode via `m` (Paling Mudah):**
    ```javascript
    await m.setTimeFormat(true); // Gunakan format waktu 24 jam
    ```
*   **Contoh Kode via Socket `conn`:**
    ```javascript
    await conn.setTimeFormat(false); // Gunakan format waktu 12 jam (AM/PM)
    ```
</details>

<details>
<summary><strong>🔍 Advanced Protobuf Fields & Settings (Low-Level Analysis)</strong></summary>

Dokumentasi hasil analisis low-level file `WAProto.proto` mengenai fitur-fitur internal protokol WhatsApp yang dapat dimanipulasi atau dikonfigurasi melalui payload pesan:

---

### 1. 🛡️ Batasan Fitur Pesan (`FeatureEligibilities`)
Disematkan di dalam `ContextInfo` -> `FeatureEligibilities` untuk mengontrol ketersediaan fitur interaktif balon chat secara spesifik:
*   `cannotBeReactedTo` (Tipe: `bool`): Jika bernilai `true`, balon chat pesan tidak bisa diberi emoji reaksi oleh orang lain.
*   `canReceiveMultiReact` (Tipe: `bool`): Mengizinkan pengirim/penerima menaruh lebih dari satu emoji reaksi pada balon pesan yang sama.
*   `cannotBeRanked` (Tipe: `bool`): Menghentikan pesan dari pemeringkatan algoritma lokal.
*   `canBeReshared` (Tipe: `bool`): Menentukan apakah pesan boleh dibagikan kembali.

---

### 2. 👥 Audit Mantan Anggota Grup (`PastParticipant` / `PastParticipants`)
Menyimpan riwayat data anggota grup yang telah meninggalkan atau dikeluarkan dari obrolan grup:
*   `userJid`: ID pengguna mantan anggota.
*   `leaveReason`:
    *   `LEFT` (Keluar secara sukarela).
    *   `REMOVED` (Ditendang/dikeluarkan oleh administrator grup).
*   `leaveTs`: Stempel waktu (timestamp) detik saat mereka keluar.

---

### 3. 📝 Catatan Chat / Memo Obrolan (`NoteEditAction`)
Sinkronisasi memo kustom internal per room chat yang disimpan oleh pengguna:
*   `chatJid`: Ruang obrolan tempat catatan disimpan.
*   `unstructuredContent`: Teks catatan/memo bebas.
*   `deleted`: Menandai apakah catatan telah dihapus.
*   `createdAt`: Waktu pembuatan catatan.

---

### 4. 🎛️ Pengaturan Global Akun (`GlobalSettings`)
Menyinkronkan preferensi akun utama ke perangkat pendamping (companion devices):
*   `mediaVisibility` (Enum `MediaVisibility`): Mengatur kemunculan file media yang diunduh ke galeri ponsel secara global.
*   `autoUnarchiveChats` (Tipe: `bool`): Menentukan apakah obrolan terarsip otomatis dikembalikan ke daftar chat aktif saat menerima pesan baru.
*   `photoQualityMode` & `videoQualityMode`: Menentukan default resolusi media (HD/Standard) saat pengiriman.
*   `fontSize`: Mengatur ukuran tampilan teks.

---

### 5. 👥 Privasi Cerita Status (`StatusPrivacyAction`)
Menyinkronkan setelan siapa saja yang berhak melihat status/cerita Anda:
*   `mode` (Enum `StatusDistributionMode`):
    *   `ALLOW_LIST` (Hanya bagikan dengan daftar kontak terpilih).
    *   `DENY_LIST` (Bagikan dengan semua kontak kecuali daftar terpilih).
    *   `CONTACTS` (Bagikan ke seluruh kontak).
    *   `CLOSE_FRIENDS` (Bagikan hanya ke Teman Dekat).
*   `userJid`: Daftar kontak JID target filter.

---

### 6. ⭐ Daftar Kontak Favorit (`FavoritesAction`)
Menyinkronkan kontak-kontak yang ditandai sebagai "Favorit" oleh pengguna untuk filter bilah navigasi chat:
*   `Favorite.id`: JID kontak/chat favorit.

---

### 7. 🎨 Warna & Latar Belakang Kartu Uang (`PaymentBackground`)
Mengatur kustomisasi visual latar belakang (background) kartu transfer uang pada fitur WhatsApp Pay secara terstruktur:
*   `placeholderArgb`, `textArgb`, `subtextArgb` (Tipe: `fixed32`): Kode warna ARGB kustom untuk placeholder, teks utama, dan teks sekunder.
*   `mediaData`: Aset gambar background kustom yang diunggah ke server media WhatsApp.

---

### 8. 💬 Relasi Utas Komentar (`CommentMetadata`)
Metadata yang disematkan pada pesan bertipe komentar (commentMessage) untuk menunjuk ke pesan induk:
*   `commentParentKey`: Kunci identitas (MessageKey) pesan induk yang dikomentari.
*   `replyCount`: Jumlah balasan komentar di bawah utas pesan tersebut.

---

### 9. 📈 Parameter Pelacakan Kampanye Tautan (`UTMInfo`)
Disematkan di dalam `ContextInfo` -> `utm` untuk mengirim parameter analitik URL pelacak tautan secara native:
*   `utmSource`: Sumber link/iklan (seperti `facebook`, `google`).
*   `utmCampaign`: Nama kampanye analitik.

---

### 10. 👥 Sebut Grup di Balon Chat (`GroupMention`)
Menyebut/mentag satu grup utuh di dalam balon chat dengan metadata khusus:
*   `groupJid`: JID grup yang disebutkan.
*   `groupSubject`: Judul/nama grup.

---

### 11. 🔒 Pengaturan Penguncian Obrolan (`ChatLockSettings`)
Mengatur setelan sinkronisasi fitur Chat Lock (Kunci Chat) antar perangkat:
*   `hideLockedChats` (Tipe: `bool`): Menyembunyikan daftar chat yang dikunci dari tampilan depan.
*   `secretCode`: Kata sandi rahasia untuk membuka daftar chat terkunci.

---

### 12. 🔔 Sinkronisasi Notifikasi Web (`WebNotificationsInfo`)
Mengatur notifikasi push chat yang belum dibaca dari sisi browser pendamping:
*   `unreadChats`: Jumlah chat yang belum dibaca.
*   `notifyMessageCount`: Jumlah notifikasi aktif.
*   `notifyMessages`: Rekap list pesan baru untuk notifikasi.

---

### 13. 🎫 Informasi Verifikasi Nama Bisnis (`VerifiedNameCertificate`)
Sertifikat resmi yang ditandatangani oleh Meta untuk memvalidasi nama bisnis dan tanda centang hijau resmi pada akun WhatsApp Business:
*   `details.verifiedName`: Nama resmi bisnis yang terverifikasi.
*   `details.localizedNames` (`LocalizedName`): Kumpulan nama bisnis resmi yang disesuaikan per kode bahasa (`lg`) dan kode negara (`lc`).
*   `signature` & `serverSignature`: Tanda tangan kriptografi otentikasi.
</details>

---

## 🛡️ Disclaimer
This project is **not affiliated** with WhatsApp/Meta. Use at your own risk.  
Proyek ini dikembangkan untuk tujuan edukasi dan kemudahan pengembangan bot. Penyalahgunaan fitur dapat berakibat pada pemblokiran akun.

## ⚡ Contact & Support
- **Telegram**: [t.me/@FreeZeeHost](https://t.me/FreeZeeHost)
- **Gmail**: freezeehost@gmail.com

## 👥 Contributors & Credits
- **FreeZeeHost Team** (Main Developer)
- **Claude** (AI Assistant - Anthropic)
- **Google Antigravity & Gemini CLI** (AI Assistant - Google DeepMind)

---
<div align="center">
  Made with ❤️ by <b>FreeZeeHost Team</b>
</div>
