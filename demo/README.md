# WhatsApp Backup Explorer — Demo Dataset

A self-contained, 100% synthetic demo dataset (`Files/msgstore.db`, `Files/contacts.csv`, and `Files/WhatsApp/Media/`) ready to deploy with Docker Compose. Contains **zero personal information** — all contacts use reserved `555-01xx` fictional numbers, all media is royalty-free or AI-generated with EXIF metadata stripped, and all messages are synthetic.

## Quick Start (Docker Compose)

From this `demo/` directory:

```bash
docker compose up -d
```

Then open **http://localhost:3000/fe/** in your browser.

> If you want to build from the local repository source instead of pulling `nicufrm/wabackupexplorer`, run:
> ```bash
> docker compose up -d --build
> ```

## What's Included

- **9 chats & ~1,000+ messages spanning 2023–2026**:
  - Direct chats, multi-member group chats, archived chats, and an unsaved phone number (`+15550198842`)
  - All supported message types: text, single-emoji jumbo messages, URLs with link preview thumbnails, `@mentions`, quoted replies (including cross-history quote jumps), images, playable videos, looping GIFs, voice notes, transparent stickers, downloadable documents (PDF, CSV, TXT), deleted messages, and system/control banners
  - Starred messages across multiple chats
  - Full-year coverage for **On This Day** memories, **Timeline Scrubber**, **Calendar**, **Media Gallery**, **Stats**, and **Export** (Markdown / JSON / HTML)

## Regenerating the Demo Database

From the repository root (requires `npm install`):

```bash
node demo/generate-demo.mjs
```
