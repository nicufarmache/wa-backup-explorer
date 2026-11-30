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

- **25 visible chats & ~4,940 messages spanning 2022–2026**:
  - Direct chats, multi-member group chats, a Community (*City Outdoors Community 🌲*), a Channel (*Trail Conditions Weekly*), 4 archived chats, custom chat labels, LID push names, and an unsaved phone number (`+15550198842`)
  - **Every supported WhatsApp feature**:
    - Emoji **reactions** (540+), **edited** badges, **pinned** messages, **forwarded / frequently forwarded** tags, **disappearing/ephemeral** messages
    - **Polls** with voter breakdowns, **Events** with Going/Can't Go RSVPs, **Locations & Live Locations**, shared **Contact vCards**
    - **Photo Albums**, **View-Once** media, circular **Video Notes**, **Voice Notes** with waveforms & transcriptions, **Rich Link Previews**, structured **@Mentions**, **Business Template** cards with buttons, **Admin-Revoked** & deleted messages, and rich **System Events**
    - **Calls** view (16 voice, video, missed & group calls + in-chat call logs), **Statuses** view (8 photo, video & colorful text stories), and **Chat Info Drawer** (active/past participants & pinned messages)
    - **Starred** messages, **On This Day** (365/365 calendar days), **Timeline Scrubber**, **Calendar**, **Media Gallery**, **Stats**, and **Export** (Markdown / JSON / HTML)

## Regenerating the Demo Database

From the repository root (requires `npm install`):

```bash
node demo/generate-demo.mjs
```
