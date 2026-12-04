# WhatsApp Backup Explorer

A local, self-hosted web application for browsing, searching, and exporting decrypted Android WhatsApp backups (`msgstore.db`) with full media, contacts, and modern WhatsApp message support.

**[Live Demo → wabackup.nnnn.icu](https://wabackup.nnnn.icu)** *(100% synthetic dataset — no login or personal data required)*

[![WhatsApp Backup Explorer Screenshot](docs/screenshot.png)](https://wabackup.nnnn.icu)

Built with **Svelte 5**, **TypeScript**, **Vite 6**, **Tailwind CSS v4**, **Node.js**, **Express 5**, **SQLite (`better-sqlite3`)**, and **Docker** (multi-arch `linux/amd64` & `linux/arm64`).

## Features

- **Full chat & message fidelity:** Direct chats, groups, Communities, Channels, archived chats, custom labels, emoji reactions, edited/pinned/forwarded/disappearing messages, and `@mentions`.
- **Rich attachments & cards:** Photo albums, view-once media, circular video notes, voice notes (with waveforms & transcriptions), polls with voter breakdowns, events with RSVPs, locations & live locations, contact vCards, link previews, and business templates.
- **Navigation & discovery:** Calls view, Statuses viewer, Chat Info drawer, Starred messages, **On This Day**, Calendar & Timeline scrubber, Media Gallery, and chat Statistics.
- **Export:** Export conversations to **Markdown**, **JSON**, or **HTML**.
- **Privacy-first:** Runs 100% locally against your own files or via Docker; includes optional automatic `crypt15` decryption on container startup via [`wa-crypt-tools`](https://github.com/ElDavoo/wa-crypt-tools).

## Try the Live Demo (No Personal Data Required)

Try it immediately at **[https://wabackup.nnnn.icu](https://wabackup.nnnn.icu)**, or run the self-contained, 100% synthetic demo dataset locally (`demo/` — 25 chats, ~4,940 messages, zero PII):

```bash
git clone https://github.com/nicufarmache/wa-backup-explorer.git
cd wa-backup-explorer/demo
docker compose up -d --build
```

Open **http://localhost:3000/fe/** in your browser. See [demo/README.md](demo/README.md) for details.

## Quick Start with Your Own Backup

### Option A: Docker Compose (Recommended)

1. Copy `docker-compose.sample.yaml` to `docker-compose.yaml` (or use `compose.yaml` to build from source).
2. Place your files in the mounted directories:
   - `./Key/encrypted_backup.key` (for automatic `crypt15` decryption on startup)
   - `./Files/WhatsApp/` (from `Android/media/com.whatsapp/WhatsApp/`)
   - `./Files/contacts.csv` (exported as Google CSV from [Google Contacts](https://contacts.google.com/))
3. Start the container:
   ```bash
   docker compose up -d
   ```
4. Open **http://localhost:3000/fe/**.

### Option B: Local Development (Node.js 22+)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy your WhatsApp folder and `contacts.csv` into `Files/`, and decrypt your database with [`wa-crypt-tools`](https://github.com/ElDavoo/wa-crypt-tools):
   ```bash
   # crypt14
   wadecrypt -v Key/key Files/WhatsApp/Databases/msgstore.db.crypt14 Files/msgstore.db

   # crypt15
   wadecrypt -v Key/encrypted_backup.key Files/WhatsApp/Databases/msgstore.db.crypt15 Files/msgstore.db
   ```
3. Run the backend and Vite dev server concurrently:
   ```bash
   npm run dev
   ```
4. Open **http://localhost:3000/fe/**.

### Useful Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Run Express backend (`--watch`) and Vite frontend together |
| `npm run check` | Run `svelte-check` TypeScript type-checking |
| `npm run febuild` | Build production frontend bundle (`frontend/dist`) |
| `npm start` | Start production Express server |
| `npm run docker-build` | Build multi-arch Docker image (`linux/amd64`, `linux/arm64`) |

---

<details>
<summary><strong>How to extract your WhatsApp decryption key</strong></summary>

#### Option 1: Generate from 64-digit E2E encryption key
```bash
wacreatekey -v --hex ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff
```

#### Option 2: Android Studio Emulator + rootAVD
1. Install Android Studio and create a Google Play emulator with sufficient storage (tested on Pixel 6a / Android 13 Tiramisu).
2. Start the emulator and verify `adb shell` works.
3. Download [rootAVD](https://gitlab.com/newbit/rootAVD) and patch the ramdisk:
   ```bash
   ./rootAVD.sh ListAllAVDs
   ./rootAVD.sh system-images/android-33/google_apis_playstore/arm64-v8a/ramdisk.img
   ```
4. Cold boot the emulator, verify root (`adb shell` → `su` → `whoami`), then install WhatsApp and restore your backup.
5. Copy and pull the key files:
   ```bash
   adb shell
   su
   cp /data/data/com.whatsapp/files/key /storage/emulated/0/Download/
   cp /data/data/com.whatsapp/files/encrypted_backup.key /storage/emulated/0/Download/
   exit && exit
   adb pull /storage/emulated/0/Download/key
   adb pull /storage/emulated/0/Download/encrypted_backup.key
   ```
6. Shut down the emulator and sign back into WhatsApp on your phone.

#### Option 3: NoxPlayer
1. Install [NoxPlayer](https://www.bignox.com/), enable root in settings, sign in to Google, install WhatsApp, and restore your backup.
2. Using Amaze File Manager, copy `/data/data/com.whatsapp/files/key` to `/mnt/shared/`.
3. Retrieve the file on macOS from `/Users/<user>/Library/Application Support/NoxAppPlayer/Nox_share/`.
4. Close NoxPlayer and reactivate WhatsApp on your phone.

</details>

<details>
<summary><strong>Tip: Copying large WhatsApp folders from Android</strong></summary>

If `Android/media/com.whatsapp/` has too many files for reliable USB transfer:
1. Install [RCX](https://x0b.github.io/) on your phone and grant file access permissions.
2. Start a local WebDAV server on your computer (e.g., WebDAV Nav Server).
3. Add the WebDAV server as a remote in RCX, open it, tap **(+)** → **Upload Files**, and select `Android/media/com.whatsapp/`.
4. *(Optional)* Enable **Stay awake** in Android Developer Options during transfer.

</details>

## License

[ISC](LICENSE) © Nicolae Farmache
