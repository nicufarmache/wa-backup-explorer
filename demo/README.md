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

- **23 chats & ~5,000 messages spanning 2022–2026**:
  - 11 direct chats, 12 multi-member group chats, 4 archived chats, and 2 unsaved phone numbers (`+15550194417`, `+15550198842`)
  - All supported message types: natural multi-turn text bursts, single-emoji jumbo messages, URLs with link preview thumbnails, `@mentions`, ~960+ quoted replies (including quoted media and cross-history quote jumps), images, playable videos, looping GIFs, voice notes, transparent stickers, downloadable documents (PDF, CSV, TXT), deleted messages, and system/control banners
  - Starred messages across multiple chats
  - Full-year coverage for **On This Day** memories, **Timeline Scrubber**, **Calendar**, **Media Gallery**, **Stats**, and **Export** (Markdown / JSON / HTML)

## Regenerating the Demo Database

From the repository root (requires `npm install`):

```bash
node demo/generate-demo.mjs
```
