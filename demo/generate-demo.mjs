#!/usr/bin/env node
/**
 * Deterministic demo database & contacts generator for WhatsApp Backup Explorer.
 * Produces a 100% synthetic, privacy-safe SQLite database (demo/Files/msgstore.db)
 * and Google Contacts CSV (demo/Files/contacts.csv) referencing demo media files.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FILES_DIR = path.join(__dirname, 'Files');
const MEDIA_ROOT = path.join(FILES_DIR, 'WhatsApp');
const DB_PATH = path.join(FILES_DIR, 'msgstore.db');
const CONTACTS_PATH = path.join(FILES_DIR, 'contacts.csv');

// Deterministic PRNG (Mulberry32)
function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = createRng(20261130);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const randInt = (min, max) => Math.floor(rand() * (max - min + 1)) + min;

// Message type constants matching frontend/src/consts.ts
const TYPE = {
  TEXT: 0,
  IMAGE: 1,
  AUDIO: 2,
  VIDEO: 3,
  FILE: 9,
  GIF: 13,
  DELETED: 15,
  STICKER: 20,
};

const ACTION_TYPE = {
  CHANGE_GROUP_ICON: 6,
  CHANGE_STATUS: 11,
  ADDED_YOU: 12,
  CODE_CHANGED: 18,
  MESSAGES_ARE_ENCRYPTED: 67,
};

const STATUS = {
  READ: 0,
  SERVER: 4,
  DEVICE: 5,
  CONTROL: 6,
};

// Fictional contacts using reserved NANP 555-01xx fiction range
const PEOPLE = {
  maya: { id: 1, name: 'Maya Lin', phone: '15550101001', lidId: 101 },
  samir: { id: 2, name: 'Samir Patel', phone: '15550101002' },
  clara: { id: 3, name: 'Clara Morales', phone: '15550101003' },
  theo: { id: 4, name: 'Theo Novak', phone: '15550101004' },
  hannah: { id: 5, name: 'Hannah Okafor', phone: '15550101005' },
  david: { id: 6, name: 'David Chen', phone: '15550101006' },
  mom: { id: 7, name: 'Mom', phone: '15550101007' },
  // Intentionally NOT in contacts.csv to demonstrate +number fallback
  courier: { id: 8, name: null, phone: '15550198842' },
};

const GROUPS = {
  hikers: { id: 20, raw: '120363000000000001@g.us', subject: 'Weekend Hikers 🏔️' },
  apt4b: { id: 21, raw: '120363000000000002@g.us', subject: 'Apartment 4B' },
  bookclub: { id: 22, raw: '120363000000000003@g.us', subject: 'Book Club 📚' },
  sprint: { id: 23, raw: '120363000000000004@g.us', subject: 'Design Sprint Crew' },
  lisbon: { id: 24, raw: '120363000000000005@g.us', subject: 'Lisbon Trip 2024 🇵🇹' },
};

// Helper to inspect real media files on disk
function mediaInfo(relPath, fallback = {}) {
  const full = path.join(MEDIA_ROOT, relPath);
  const stat = fs.existsSync(full) ? fs.statSync(full) : null;
  return {
    file_path: relPath,
    file_size: stat ? stat.size : fallback.file_size ?? 45000,
    width: fallback.width ?? null,
    height: fallback.height ?? null,
    mime_type: fallback.mime_type ?? null,
    media_name: fallback.media_name ?? null,
  };
}

// Read a small JPEG buffer for link-preview thumbnails
function readThumbBuffer(relPath) {
  const full = path.join(MEDIA_ROOT, relPath);
  if (!fs.existsSync(full)) return null;
  return fs.readFileSync(full);
}

const MEDIA = {
  imgCoffee: mediaInfo('Media/WhatsApp Images/IMG-20261128-WA0001.jpg', {
    width: 1080,
    height: 806,
    mime_type: 'image/jpeg',
  }),
  imgHikeHero: mediaInfo('Media/WhatsApp Images/IMG-20261120-WA0002.jpg', {
    width: 1080,
    height: 806,
    mime_type: 'image/jpeg',
  }),
  imgRidge: mediaInfo('Media/WhatsApp Images/IMG-20240618-WA0001.jpg', {
    width: 900,
    height: 600,
    mime_type: 'image/jpeg',
  }),
  imgSnow: mediaInfo('Media/WhatsApp Images/IMG-20240712-WA0002.jpg', {
    width: 900,
    height: 600,
    mime_type: 'image/jpeg',
  }),
  imgLisbon: mediaInfo('Media/WhatsApp Images/IMG-20241005-WA0003.jpg', {
    width: 900,
    height: 600,
    mime_type: 'image/jpeg',
  }),
  imgFood: mediaInfo('Media/WhatsApp Images/IMG-20250321-WA0004.jpg', {
    width: 900,
    height: 600,
    mime_type: 'image/jpeg',
  }),
  imgBooks: mediaInfo('Media/WhatsApp Images/IMG-20250514-WA0005.jpg', {
    width: 900,
    height: 600,
    mime_type: 'image/jpeg',
  }),
  imgValley: mediaInfo('Media/WhatsApp Images/IMG-20250809-WA0006.jpg', {
    width: 900,
    height: 600,
    mime_type: 'image/jpeg',
  }),
  imgDog: mediaInfo('Media/WhatsApp Images/IMG-20260211-WA0007.jpg', {
    width: 700,
    height: 900,
    mime_type: 'image/jpeg',
  }),
  imgForest: mediaInfo('Media/WhatsApp Images/IMG-20260622-WA0008.jpg', {
    width: 900,
    height: 600,
    mime_type: 'image/jpeg',
  }),
  vidHike: mediaInfo('Media/WhatsApp Video/VID-20261115-WA0001.mp4', {
    width: 640,
    height: 480,
    mime_type: 'video/mp4',
  }),
  vidLisbon: mediaInfo('Media/WhatsApp Video/VID-20260714-WA0002.mp4', {
    width: 640,
    height: 426,
    mime_type: 'video/mp4',
  }),
  gifCoffee: mediaInfo('Media/WhatsApp Animated Gifs/VID-20261122-WA0001.mp4', {
    width: 400,
    height: 300,
    mime_type: 'video/mp4',
  }),
  gifDog: mediaInfo('Media/WhatsApp Animated Gifs/VID-20261005-WA0002.mp4', {
    width: 320,
    height: 400,
    mime_type: 'video/mp4',
  }),
  pttCafe: mediaInfo('Media/WhatsApp Voice Notes/PTT-20261127-WA0001.ogg', {
    mime_type: 'audio/ogg; codecs=opus',
  }),
  pttHike: mediaInfo('Media/WhatsApp Voice Notes/PTT-20261110-WA0002.ogg', {
    mime_type: 'audio/ogg; codecs=opus',
  }),
  pttMom: mediaInfo('Media/WhatsApp Voice Notes/PTT-20260918-WA0003.ogg', {
    mime_type: 'audio/ogg; codecs=opus',
  }),
  stkCoffee: mediaInfo('Media/WhatsApp Stickers/STK-20261125-WA0001.webp', {
    width: 512,
    height: 512,
    mime_type: 'image/webp',
  }),
  stkCat: mediaInfo('Media/WhatsApp Stickers/STK-20261118-WA0002.webp', {
    width: 512,
    height: 512,
    mime_type: 'image/webp',
  }),
  docLisbon: mediaInfo('Media/WhatsApp Documents/Lisbon_Itinerary_2024.pdf', {
    mime_type: 'application/pdf',
    media_name: 'Lisbon_Itinerary_2024.pdf',
  }),
  docPacking: mediaInfo('Media/WhatsApp Documents/Trail_Packing_List.csv', {
    mime_type: 'text/csv',
    media_name: 'Trail_Packing_List.csv',
  }),
  docBooks: mediaInfo('Media/WhatsApp Documents/Book_Club_Reading_List.txt', {
    mime_type: 'text/plain',
    media_name: 'Book_Club_Reading_List.txt',
  }),
};

// Write Google Contacts CSV
function writeContactsCsv() {
  const header = 'Name,First Name,Middle Name,Last Name,Phone 1 - Type,Phone 1 - Value';
  const rows = Object.values(PEOPLE)
    .filter((p) => p.name)
    .map((p) => {
      const parts = p.name.split(' ');
      const first = parts[0] || '';
      const last = parts.slice(1).join(' ');
      const formattedPhone = `+1 ${p.phone.slice(1, 4)}-${p.phone.slice(4, 7)}-${p.phone.slice(7)}`;
      return `"${p.name}","${first}","","${last}","Mobile","${formattedPhone}"`;
    });
  fs.writeFileSync(CONTACTS_PATH, [header, ...rows].join('\n') + '\n', 'utf-8');
}

// Build timestamp in ms (UTC-ish local friendly)
function ts(year, month, day, hour = 10, minute = 0, second = 0) {
  return new Date(year, month - 1, day, hour, minute, second).getTime();
}

// Natural everyday micro-conversations for rich multi-year history & On This Day coverage
const FILLER_DIRECT_MAYA = [
  ['Morning! Did you end up trying that new espresso roast?', 'Yes!! Way smoother than the last bag, zero bitterness.'],
  ['Are we still on for Thursday dinner?', '100%, I booked a table at 7:30 by the window.'],
  ['Just walked past the bakery and they have cardamom buns today', 'Grab two please, I will owe you forever 🙏'],
  ['How did the presentation go?', 'Better than expected! Nobody asked about slide 14 😂'],
  ['Sending you the playlist I was talking about: https://example.com/playlists/sunday-morning', 'Ooh nice, putting this on while I cook.'],
  ['Did you see the sunset tonight? Unreal colors.', 'Right?! The whole sky turned bright pink for like ten minutes.'],
  ['Quick question — do you still have my spare bike pump?', 'Yep, hanging right by the front door. Swing by anytime!'],
  ['Finished that show you recommended in two nights', 'Hahaha told you the cliffhanger in episode 3 was unfair!'],
  ['Coffee walk before lunch?', 'Give me 15 minutes to wrap up this email and I am in.'],
  ['Just found a tiny used bookstore two blocks from the station', 'Dangerous information for both of our shelves 📚'],
  ['Rainy afternoon = perfect excuse for ramen', 'Say no more. Meet at the usual spot at 6?'],
  ['Remember that little cafe in Lisbon with the tiled wall?', 'Every single time I drink an espresso! Still dreaming of those pasteis de nata.'],
];

const FILLER_HIKERS = [
  [PEOPLE.samir, 'Trail report says the upper ridge is completely dry now!', PEOPLE.clara, 'Awesome, no gaiters needed this weekend then.'],
  [PEOPLE.theo, 'Who is driving up on Saturday? I can fit three people + packs.', PEOPLE.maya, 'Count me in! I will bring a thermos of hot coffee.'],
  [PEOPLE.clara, 'Reminder to check the weather tonight — looks crisp and sunny at 14°C.', PEOPLE.samir, 'Ideal hiking weather ☀️'],
  [PEOPLE.maya, 'Just spotted a new 12km loop near Cedar Creek: https://example.com/trails/cedar-creek', PEOPLE.theo, 'Adding that to our autumn shortlist!'],
  [PEOPLE.samir, 'Anyone need spare trekking poles for tomorrow?', PEOPLE.clara, 'I am good, thanks! Bringing extra trail mix for everyone though.'],
  [PEOPLE.theo, 'Sunrise was totally worth the 6am alarm today', PEOPLE.maya, '10/10 views, even if my legs disagree right now 😅'],
];

const FILLER_APT4B = [
  [PEOPLE.clara, 'Heads up, the building water shutoff is tomorrow from 10 to 11am.', PEOPLE.david, 'Thanks for the reminder, filling a kettle tonight.'],
  [PEOPLE.david, 'Picked up dish soap, paper towels, and oat milk!', PEOPLE.clara, 'Legend! Put it on Splitwise whenever you get a sec.'],
  [PEOPLE.clara, 'Anyone want leftover veggie curry? Made way too much.', PEOPLE.david, 'Yes please!! Saving me from cooking tonight.'],
  [PEOPLE.david, 'Package for Apartment 4B was left by the mailboxes.', PEOPLE.clara, 'Got it, thanks!'],
  [PEOPLE.clara, 'Should we do a quick balcony plant rescue this Sunday?', PEOPLE.david, 'Definitely, the basil is looking dramatic again 🌿'],
];

const FILLER_BOOKCLUB = [
  [PEOPLE.hannah, 'Halfway through this month’s book and I cannot put it down.', PEOPLE.maya, 'Same! That twist in chapter 9 completely caught me off guard.'],
  [PEOPLE.clara, 'Hosting at my place next Wednesday at 7pm — tea and cookies provided.', PEOPLE.samir, 'Bringing the lemon cake from the corner bakery!'],
  [PEOPLE.samir, 'Found a great interview with the author: https://example.com/books/author-interview', PEOPLE.hannah, 'Bookmarking this for after I finish the last two chapters!'],
  [PEOPLE.maya, 'Nominating a sci-fi pick for next month — anyone up for Ursula K. Le Guin?', PEOPLE.clara, 'Always yes!'],
];

const FILLER_MOM = [
  ['Hi sweetie! Hope you are having a good week ❤️', 'Thanks Mom! Busy week but getting some rest this weekend.'],
  ['Made your favorite tomato basil pasta tonight, wish you were here!', 'Save me the recipe again, mine never tastes quite like yours!'],
  ['Did you remember to take a jacket today? Looked chilly on the forecast.', 'Yes Mom, wearing the warm one 😄'],
  ['Call me on Sunday afternoon when you have a free moment!', 'Will do! Around 4pm works great.'],
  ['Looked through our old summer photos today, such a nice trip.', 'We need to plan another family weekend soon!'],
];

const FILLER_SAMIR = [
  ['Did you try the new SQLite FTS query?', 'Yeah, dropped search latency down to like 4ms!'],
  ['Grabbing lunch near the park if you are around', 'Walking over in 10!'],
  ['Check out this article on local-first apps: https://example.com/articles/local-first', 'Super clean writeup, thanks for sending!'],
  ['Still on for bouldering Tuesday evening?', 'Yep, packing my shoes now.'],
];

const FILLER_SPRINT = [
  [PEOPLE.hannah, 'Pushed the updated dark mode palette to staging.', PEOPLE.david, 'Looks super crisp! Contrast on the sidebar is much better now.'],
  [PEOPLE.theo, 'Quick sync at 2pm to review the export modal?', PEOPLE.hannah, 'Works for me — I will share the prototype link beforehand.'],
  [PEOPLE.david, 'All integration checks are green after the latest merge ✅', PEOPLE.theo, 'Nice work everyone!'],
];

function buildDatabase() {
  fs.mkdirSync(FILES_DIR, { recursive: true });
  for (const ext of ['', '-wal', '-shm']) {
    const p = DB_PATH + ext;
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = DELETE');

  // Create exact schema queried by src/controllers/*.js
  db.exec(`
    CREATE TABLE jid (
      _id INTEGER PRIMARY KEY,
      user TEXT,
      raw_string TEXT
    );

    CREATE TABLE jid_map (
      lid_row_id INTEGER PRIMARY KEY,
      jid_row_id INTEGER NOT NULL
    );

    CREATE TABLE chat_view (
      _id INTEGER PRIMARY KEY,
      jid_row_id INTEGER NOT NULL,
      subject TEXT,
      sort_timestamp INTEGER NOT NULL DEFAULT 0,
      created_timestamp INTEGER NOT NULL DEFAULT 0,
      archived INTEGER NOT NULL DEFAULT 0,
      display_message_row_id INTEGER
    );

    CREATE TABLE message (
      _id INTEGER PRIMARY KEY AUTOINCREMENT,
      chat_row_id INTEGER NOT NULL,
      from_me INTEGER NOT NULL DEFAULT 0,
      key_id TEXT NOT NULL,
      sender_jid_row_id INTEGER,
      status INTEGER NOT NULL DEFAULT 0,
      broadcast INTEGER NOT NULL DEFAULT 0,
      recipient_count INTEGER NOT NULL DEFAULT 0,
      participant_hash TEXT,
      origination_flags INTEGER NOT NULL DEFAULT 0,
      origin INTEGER NOT NULL DEFAULT 0,
      timestamp INTEGER NOT NULL,
      received_timestamp INTEGER NOT NULL,
      receipt_server_timestamp INTEGER NOT NULL DEFAULT 0,
      message_type INTEGER NOT NULL DEFAULT 0,
      text_data TEXT,
      starred INTEGER NOT NULL DEFAULT 0,
      lookup_tables INTEGER NOT NULL DEFAULT 0,
      sort_id INTEGER NOT NULL DEFAULT 0,
      message_add_on_flags INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE message_media (
      message_row_id INTEGER PRIMARY KEY,
      file_path TEXT,
      width INTEGER,
      height INTEGER,
      media_name TEXT,
      mime_type TEXT,
      file_size INTEGER,
      media_caption TEXT
    );

    CREATE TABLE message_thumbnail (
      message_row_id INTEGER PRIMARY KEY,
      thumbnail BLOB
    );

    CREATE TABLE message_quoted (
      message_row_id INTEGER PRIMARY KEY,
      from_me INTEGER NOT NULL DEFAULT 0,
      timestamp INTEGER NOT NULL,
      message_type INTEGER NOT NULL DEFAULT 0,
      text_data TEXT,
      key_id TEXT NOT NULL,
      sender_jid_row_id INTEGER
    );

    CREATE TABLE message_quoted_media (
      message_row_id INTEGER PRIMARY KEY,
      file_path TEXT,
      width INTEGER,
      height INTEGER,
      thumbnail BLOB
    );

    CREATE TABLE message_system (
      message_row_id INTEGER PRIMARY KEY,
      action_type INTEGER NOT NULL
    );
  `);

  // Insert JIDs
  const insertJid = db.prepare('INSERT INTO jid (_id, user, raw_string) VALUES (?, ?, ?)');
  const insertJidMap = db.prepare('INSERT INTO jid_map (lid_row_id, jid_row_id) VALUES (?, ?)');

  for (const person of Object.values(PEOPLE)) {
    insertJid.run(person.id, person.phone, `${person.phone}@s.whatsapp.net`);
    if (person.lidId) {
      // Simulate WhatsApp LID mapping for Maya to exercise jid_map JOINs
      insertJid.run(person.lidId, `lid_${person.id}`, `lid_${person.id}@lid`);
      insertJidMap.run(person.lidId, person.id);
    }
  }
  for (const grp of Object.values(GROUPS)) {
    insertJid.run(grp.id, grp.raw.split('@')[0], grp.raw);
  }

  // Define chats
  const CHATS = [
    { id: 1, jid: PEOPLE.maya.lidId, subject: null, archived: 0, created: ts(2023, 1, 5, 9, 0) },
    { id: 2, jid: GROUPS.hikers.id, subject: GROUPS.hikers.subject, archived: 0, created: ts(2023, 3, 12, 11, 0) },
    { id: 3, jid: GROUPS.apt4b.id, subject: GROUPS.apt4b.subject, archived: 0, created: ts(2023, 6, 1, 14, 0) },
    { id: 4, jid: GROUPS.bookclub.id, subject: GROUPS.bookclub.subject, archived: 0, created: ts(2023, 9, 10, 18, 0) },
    { id: 5, jid: PEOPLE.mom.id, subject: null, archived: 0, created: ts(2023, 1, 2, 10, 0) },
    { id: 6, jid: PEOPLE.samir.id, subject: null, archived: 0, created: ts(2023, 2, 18, 12, 0) },
    { id: 7, jid: GROUPS.sprint.id, subject: GROUPS.sprint.subject, archived: 0, created: ts(2024, 4, 3, 9, 30) },
    { id: 8, jid: GROUPS.lisbon.id, subject: GROUPS.lisbon.subject, archived: 1, created: ts(2024, 5, 15, 19, 0) },
    { id: 9, jid: PEOPLE.courier.id, subject: null, archived: 1, created: ts(2025, 11, 4, 8, 15) },
  ];

  // Collect all messages in memory first so we can sort chronologically per chat and assign clean sequential _id
  const allEvents = [];
  let keyCounter = 10000;
  const nextKey = () => `DEMOKEY${(keyCounter++).toString(16).toUpperCase()}`;

  function addEvent(ev) {
    const key_id = ev.key_id || nextKey();
    const record = {
      chat_row_id: ev.chat,
      from_me: ev.fromMe ? 1 : 0,
      key_id,
      sender_jid_row_id: ev.sender ?? null,
      status: ev.status ?? (ev.fromMe ? STATUS.READ : STATUS.READ),
      timestamp: ev.timestamp,
      message_type: ev.type ?? TYPE.TEXT,
      text_data: ev.text ?? null,
      starred: ev.starred ? 1 : 0,
      media: ev.media ?? null,
      media_caption: ev.caption ?? null,
      thumbnail: ev.thumbnail ?? null,
      quoteRef: ev.quoteRef ?? null,
      action_type: ev.actionType ?? null,
    };
    allEvents.push(record);
    return record;
  }

  // System encryption banners at start of chats
  for (const chat of CHATS) {
    addEvent({
      chat: chat.id,
      fromMe: true,
      status: STATUS.CONTROL,
      actionType: ACTION_TYPE.MESSAGES_ARE_ENCRYPTED,
      timestamp: chat.created,
    });
  }

  // Group system events
  addEvent({
    chat: 2,
    fromMe: true,
    sender: PEOPLE.maya.id,
    status: STATUS.CONTROL,
    actionType: ACTION_TYPE.ADDED_YOU,
    timestamp: ts(2023, 3, 12, 11, 1),
  });
  addEvent({
    chat: 2,
    fromMe: true,
    sender: PEOPLE.samir.id,
    status: STATUS.CONTROL,
    actionType: ACTION_TYPE.CHANGE_GROUP_ICON,
    timestamp: ts(2023, 3, 12, 11, 5),
  });
  addEvent({
    chat: 2,
    fromMe: true,
    sender: PEOPLE.clara.id,
    status: STATUS.CONTROL,
    actionType: ACTION_TYPE.CHANGE_STATUS,
    text: 'Weekend Hikers 🏔️',
    timestamp: ts(2024, 5, 2, 18, 20),
  });
  addEvent({
    chat: 3,
    fromMe: true,
    sender: PEOPLE.david.id,
    status: STATUS.CONTROL,
    actionType: ACTION_TYPE.CODE_CHANGED,
    timestamp: ts(2025, 2, 14, 15, 10),
  });

  // -------------------------------------------------------------------------
  // 1. Spread natural multi-year exchanges across ALL 365 calendar days
  //    so "On This Day", Timeline Scrubber, Calendar, and Stats look rich!
  // -------------------------------------------------------------------------
  const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (let month = 1; month <= 12; month++) {
    for (let day = 1; day <= daysInMonth[month - 1]; day++) {
      // Pick 1–2 years for each calendar day (avoiding dates after Nov 29, 2026)
      const years = [2023, 2024, 2025];
      if (month < 11 || (month === 11 && day <= 26)) years.push(2026);
      const count = (day + month) % 3 === 0 ? 2 : 1;

      for (let k = 0; k < count; k++) {
        const year = years[(day + month + k) % years.length];
        const hour = randInt(8, 21);
        const minute = randInt(0, 50);
        const baseTs = ts(year, month, day, hour, minute);

        // Rotate across active chats
        const bucket = (month * 31 + day + k) % 10;
        if (bucket <= 2) {
          const [m1, m2] = pick(FILLER_DIRECT_MAYA);
          const firstFromMe = rand() < 0.48;
          addEvent({ chat: 1, fromMe: firstFromMe, sender: firstFromMe ? null : PEOPLE.maya.lidId, text: m1, timestamp: baseTs });
          addEvent({ chat: 1, fromMe: !firstFromMe, sender: !firstFromMe ? null : PEOPLE.maya.lidId, text: m2, timestamp: baseTs + randInt(1, 8) * 60000 });
        } else if (bucket <= 4) {
          const [p1, m1, p2, m2] = pick(FILLER_HIKERS);
          addEvent({ chat: 2, fromMe: false, sender: p1.id, text: m1, timestamp: baseTs });
          addEvent({ chat: 2, fromMe: rand() < 0.35, sender: p2.id, text: m2, timestamp: baseTs + randInt(2, 12) * 60000 });
        } else if (bucket === 5) {
          const [p1, m1, p2, m2] = pick(FILLER_APT4B);
          addEvent({ chat: 3, fromMe: false, sender: p1.id, text: m1, timestamp: baseTs });
          addEvent({ chat: 3, fromMe: rand() < 0.4, sender: p2.id, text: m2, timestamp: baseTs + randInt(2, 15) * 60000 });
        } else if (bucket === 6) {
          const [p1, m1, p2, m2] = pick(FILLER_BOOKCLUB);
          addEvent({ chat: 4, fromMe: false, sender: p1.id, text: m1, timestamp: baseTs });
          addEvent({ chat: 4, fromMe: rand() < 0.35, sender: p2.id, text: m2, timestamp: baseTs + randInt(3, 18) * 60000 });
        } else if (bucket === 7) {
          const [m1, m2] = pick(FILLER_MOM);
          addEvent({ chat: 5, fromMe: false, sender: PEOPLE.mom.id, text: m1, timestamp: baseTs });
          addEvent({ chat: 5, fromMe: true, text: m2, timestamp: baseTs + randInt(5, 25) * 60000 });
        } else if (bucket === 8) {
          const [m1, m2] = pick(FILLER_SAMIR);
          const firstFromMe = rand() < 0.5;
          addEvent({ chat: 6, fromMe: firstFromMe, sender: firstFromMe ? null : PEOPLE.samir.id, text: m1, timestamp: baseTs });
          addEvent({ chat: 6, fromMe: !firstFromMe, sender: !firstFromMe ? null : PEOPLE.samir.id, text: m2, timestamp: baseTs + randInt(1, 10) * 60000 });
        } else if (year >= 2024) {
          const [p1, m1, p2, m2] = pick(FILLER_SPRINT);
          addEvent({ chat: 7, fromMe: false, sender: p1.id, text: m1, timestamp: baseTs });
          addEvent({ chat: 7, fromMe: rand() < 0.4, sender: p2.id, text: m2, timestamp: baseTs + randInt(2, 10) * 60000 });
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // 2. Hand-crafted Flagship Story Arcs & Feature Showcases
  // -------------------------------------------------------------------------
  const thumbCoffee = readThumbBuffer(MEDIA.imgCoffee.file_path);
  const thumbHike = readThumbBuffer(MEDIA.imgHikeHero.file_path);
  const thumbBooks = readThumbBuffer(MEDIA.imgBooks.file_path);

  // --- CHAT 1: MAYA LIN (Flagship chat on main screen) ---
  // Older memorable message from 2024 that will be quoted from 2026 (demonstrates cross-history quote jump!)
  const mayaOldPromise = addEvent({
    chat: 1,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    text: 'Calling it right now: one day we are going to hike that alpine lake loop at golden hour and celebrate with the best croissants in town.',
    starred: true,
    timestamp: ts(2024, 6, 15, 19, 12),
  });
  addEvent({
    chat: 1,
    fromMe: true,
    text: 'Bookmarking this message so I can hold you to it!',
    quoteRef: mayaOldPromise,
    timestamp: ts(2024, 6, 15, 19, 14),
  });

  // Recent flagship arc in November 2026 (visible immediately when opening Maya Lin!)
  const mayaHikePhoto = addEvent({
    chat: 1,
    fromMe: true,
    type: TYPE.IMAGE,
    media: MEDIA.imgHikeHero,
    text: 'Finally made it up to the alpine lake overlook at golden hour! Worth every single switchback.',
    caption: 'Finally made it up to the alpine lake overlook at golden hour! Worth every single switchback.',
    starred: true,
    timestamp: ts(2026, 11, 20, 17, 42),
  });
  addEvent({
    chat: 1,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    text: 'NO WAY!! Look at that turquoise water 😍',
    quoteRef: mayaHikePhoto,
    timestamp: ts(2026, 11, 20, 17, 45),
  });
  addEvent({
    chat: 1,
    fromMe: true,
    text: 'Two years later and we actually did it! Croissants are officially next.',
    quoteRef: mayaOldPromise, // Cross-history quote jump (2+ years back!)
    timestamp: ts(2026, 11, 20, 17, 47),
  });
  addEvent({
    chat: 1,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    text: '🎉', // Single-emoji jumbo bubble
    timestamp: ts(2026, 11, 20, 17, 48),
  });

  // Looping GIF
  addEvent({
    chat: 1,
    fromMe: true,
    type: TYPE.GIF,
    media: MEDIA.gifCoffee,
    text: 'My brain every Sunday morning',
    caption: 'My brain every Sunday morning',
    timestamp: ts(2026, 11, 22, 9, 15),
  });

  // Sticker
  addEvent({
    chat: 1,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    type: TYPE.STICKER,
    media: MEDIA.stkCoffee,
    timestamp: ts(2026, 11, 25, 8, 52),
  });

  // Link with preview thumbnail
  addEvent({
    chat: 1,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    text: 'Found the roastery we were talking about — they open at 8am on Saturdays: https://example.com/sunlit-roastery',
    thumbnail: thumbCoffee,
    starred: true,
    timestamp: ts(2026, 11, 26, 18, 30),
  });

  // Voice note
  addEvent({
    chat: 1,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    type: TYPE.AUDIO,
    media: MEDIA.pttCafe,
    timestamp: ts(2026, 11, 27, 9, 40),
  });
  addEvent({
    chat: 1,
    fromMe: true,
    text: 'On my way! Grabbing my camera too.',
    timestamp: ts(2026, 11, 27, 9, 42),
  });

  // Featured hero photo at the very bottom of Maya's chat
  const mayaCoffeePhoto = addEvent({
    chat: 1,
    fromMe: true,
    type: TYPE.IMAGE,
    media: MEDIA.imgCoffee,
    text: 'Best Saturday morning setup ☕🥐',
    caption: 'Best Saturday morning setup ☕🥐',
    starred: true,
    timestamp: ts(2026, 11, 28, 10, 18),
  });
  addEvent({
    chat: 1,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    text: 'That latte art honestly deserves a frame. Same time next weekend?',
    quoteRef: mayaCoffeePhoto,
    timestamp: ts(2026, 11, 28, 10, 24),
  });
  addEvent({
    chat: 1,
    fromMe: true,
    text: 'Count on it! Let’s check if Samir and Clara want to join after the morning walk.',
    timestamp: ts(2026, 11, 29, 11, 5),
  });

  // --- CHAT 2: WEEKEND HIKERS (Group with mentions, video, CSV doc, voice note, sticker, photos) ---
  addEvent({
    chat: 2,
    fromMe: false,
    sender: PEOPLE.samir.id,
    type: TYPE.IMAGE,
    media: MEDIA.imgRidge,
    text: 'First big ridge hike of the season!',
    caption: 'First big ridge hike of the season!',
    starred: true,
    timestamp: ts(2024, 6, 18, 13, 15),
  });
  addEvent({
    chat: 2,
    fromMe: false,
    sender: PEOPLE.clara.id,
    type: TYPE.IMAGE,
    media: MEDIA.imgValley,
    text: 'Still can’t get over the river valley view from mile 7.',
    caption: 'Still can’t get over the river valley view from mile 7.',
    timestamp: ts(2025, 8, 9, 15, 22),
  });
  addEvent({
    chat: 2,
    fromMe: true,
    type: TYPE.IMAGE,
    media: MEDIA.imgForest,
    text: 'Misty pine forest right after the morning drizzle 🌲',
    caption: 'Misty pine forest right after the morning drizzle 🌲',
    timestamp: ts(2026, 6, 22, 10, 44),
  });
  addEvent({
    chat: 2,
    fromMe: false,
    sender: PEOPLE.theo.id,
    type: TYPE.AUDIO,
    media: MEDIA.pttHike,
    timestamp: ts(2026, 11, 10, 19, 15),
  });
  addEvent({
    chat: 2,
    fromMe: true,
    type: TYPE.FILE,
    media: MEDIA.docPacking,
    text: 'Trail_Packing_List.csv',
    starred: true,
    timestamp: ts(2026, 11, 12, 20, 5),
  });
  addEvent({
    chat: 2,
    fromMe: false,
    sender: PEOPLE.maya.id,
    text: `Hey @${PEOPLE.samir.phone} and @${PEOPLE.clara.phone} — updated the carpool pickup to 8:15am sharp!`,
    timestamp: ts(2026, 11, 13, 18, 30),
  });
  const hikeVid = addEvent({
    chat: 2,
    fromMe: false,
    sender: PEOPLE.samir.id,
    type: TYPE.VIDEO,
    media: MEDIA.vidHike,
    text: 'Quick pan from the summit lookout! 🏔️',
    caption: 'Quick pan from the summit lookout! 🏔️',
    starred: true,
    timestamp: ts(2026, 11, 15, 16, 10),
  });
  addEvent({
    chat: 2,
    fromMe: false,
    sender: PEOPLE.clara.id,
    text: 'So glad we caught that golden light!',
    quoteRef: hikeVid,
    timestamp: ts(2026, 11, 15, 16, 18),
  });
  addEvent({
    chat: 2,
    fromMe: false,
    sender: PEOPLE.theo.id,
    type: TYPE.STICKER,
    media: MEDIA.stkCat,
    timestamp: ts(2026, 11, 18, 12, 4),
  });
  addEvent({
    chat: 2,
    fromMe: true,
    text: `Who’s in for one more autumn trail before December? Pinging @${PEOPLE.maya.phone} @${PEOPLE.theo.phone}`,
    timestamp: ts(2026, 11, 28, 19, 40),
  });

  // --- CHAT 3: APARTMENT 4B (Deleted message, dog photo, dog GIF, starred info) ---
  addEvent({
    chat: 3,
    fromMe: false,
    sender: PEOPLE.clara.id,
    text: 'Saving this here so we never lose it:\nBuilding Wi-Fi: Apt4B_Fiber\nTrash pickup: Tuesday & Friday mornings\nSuper’s office hours: Mon–Fri 9–5',
    starred: true,
    timestamp: ts(2023, 6, 2, 16, 0),
  });
  addEvent({
    chat: 3,
    fromMe: false,
    sender: PEOPLE.david.id,
    type: TYPE.IMAGE,
    media: MEDIA.imgDog,
    text: 'Met the neighbor’s puppy in the hallway today 🐾',
    caption: 'Met the neighbor’s puppy in the hallway today 🐾',
    starred: true,
    timestamp: ts(2026, 2, 11, 14, 22),
  });
  addEvent({
    chat: 3,
    fromMe: false,
    sender: PEOPLE.clara.id,
    type: TYPE.GIF,
    media: MEDIA.gifDog,
    text: 'Official mascot of Apartment 4B',
    caption: 'Official mascot of Apartment 4B',
    timestamp: ts(2026, 10, 5, 17, 50),
  });
  addEvent({
    chat: 3,
    fromMe: false,
    sender: PEOPLE.david.id,
    type: TYPE.DELETED,
    text: null,
    timestamp: ts(2026, 11, 21, 11, 12),
  });
  addEvent({
    chat: 3,
    fromMe: false,
    sender: PEOPLE.david.id,
    text: 'Oops wrong chat! Anyway, utilities came out to \$42 each this month.',
    timestamp: ts(2026, 11, 21, 11, 13),
  });
  addEvent({
    chat: 3,
    fromMe: true,
    text: 'Just sent my share over. Thanks for handling it David!',
    timestamp: ts(2026, 11, 27, 20, 15),
  });

  // --- CHAT 4: BOOK CLUB (Book photo, reading list TXT, link with thumbnail) ---
  addEvent({
    chat: 4,
    fromMe: false,
    sender: PEOPLE.hannah.id,
    type: TYPE.IMAGE,
    media: MEDIA.imgBooks,
    text: 'My weekend reading stack is officially out of hand 😅',
    caption: 'My weekend reading stack is officially out of hand 😅',
    timestamp: ts(2025, 5, 14, 16, 40),
  });
  addEvent({
    chat: 4,
    fromMe: true,
    type: TYPE.FILE,
    media: MEDIA.docBooks,
    text: 'Book_Club_Reading_List.txt',
    starred: true,
    timestamp: ts(2026, 9, 4, 19, 10),
  });
  addEvent({
    chat: 4,
    fromMe: false,
    sender: PEOPLE.maya.id,
    text: 'Here are the discussion prompts for Sea of Tranquility: https://example.com/bookclub/sea-of-tranquility',
    thumbnail: thumbBooks,
    starred: true,
    timestamp: ts(2026, 11, 24, 18, 5),
  });
  addEvent({
    chat: 4,
    fromMe: false,
    sender: PEOPLE.clara.id,
    text: 'Can’t wait for Wednesday! Bringing spiced apple cider.',
    timestamp: ts(2026, 11, 26, 21, 12),
  });

  // --- CHAT 5: MOM (Recipe photo, birthday voice note, single-emoji jumbo, starred recipe) ---
  addEvent({
    chat: 5,
    fromMe: false,
    sender: PEOPLE.mom.id,
    type: TYPE.IMAGE,
    media: MEDIA.imgFood,
    text: 'Fresh Sunday brunch spread before everyone arrived!',
    caption: 'Fresh Sunday brunch spread before everyone arrived!',
    starred: true,
    timestamp: ts(2025, 3, 21, 12, 30),
  });
  addEvent({
    chat: 5,
    fromMe: false,
    sender: PEOPLE.mom.id,
    text: 'Quick tomato sauce recipe:\n- 2 tbsp olive oil & 3 garlic cloves\n- 1 can San Marzano tomatoes\n- Pinch of salt, fresh basil, simmer 25 mins\n- Finish with a spoonful of pasta water!',
    starred: true,
    timestamp: ts(2025, 3, 21, 12, 35),
  });
  addEvent({
    chat: 5,
    fromMe: false,
    sender: PEOPLE.mom.id,
    type: TYPE.AUDIO,
    media: MEDIA.pttMom,
    timestamp: ts(2026, 9, 18, 9, 5),
  });
  addEvent({
    chat: 5,
    fromMe: true,
    text: '❤️',
    timestamp: ts(2026, 9, 18, 9, 12),
  });
  addEvent({
    chat: 5,
    fromMe: true,
    text: 'Love you Mom! Calling you this Sunday afternoon.',
    timestamp: ts(2026, 11, 25, 19, 45),
  });

  // --- CHAT 6: SAMIR PATEL (Snow photo, links with thumbnail) ---
  addEvent({
    chat: 6,
    fromMe: false,
    sender: PEOPLE.samir.id,
    type: TYPE.IMAGE,
    media: MEDIA.imgSnow,
    text: 'Still my favorite winter ridge shot from last year’s trip.',
    caption: 'Still my favorite winter ridge shot from last year’s trip.',
    timestamp: ts(2024, 7, 12, 14, 15),
  });
  addEvent({
    chat: 6,
    fromMe: true,
    text: 'Check out this trail map guide before Saturday: https://example.com/guides/alpine-loop',
    thumbnail: thumbHike,
    timestamp: ts(2026, 11, 19, 13, 20),
  });
  addEvent({
    chat: 6,
    fromMe: false,
    sender: PEOPLE.samir.id,
    text: 'Awesome, downloaded it for offline use. Grabbing coffee before the trailhead?',
    timestamp: ts(2026, 11, 26, 16, 10),
  });

  // --- CHAT 7: DESIGN SPRINT CREW ---
  addEvent({
    chat: 7,
    fromMe: false,
    sender: PEOPLE.hannah.id,
    text: 'Sprint recap: shipped timeline scrubber, dark mode, lightbox gallery, and Markdown/HTML export. Great release everyone!',
    starred: true,
    timestamp: ts(2026, 11, 23, 17, 30),
  });
  addEvent({
    chat: 7,
    fromMe: true,
    text: '🚀',
    timestamp: ts(2026, 11, 23, 17, 32),
  });

  // --- CHAT 8: LISBON TRIP 2024 (Archived group with PDF itinerary, video, photos) ---
  addEvent({
    chat: 8,
    fromMe: true,
    type: TYPE.FILE,
    media: MEDIA.docLisbon,
    text: 'Lisbon_Itinerary_2024.pdf',
    starred: true,
    timestamp: ts(2024, 9, 28, 18, 0),
  });
  addEvent({
    chat: 8,
    fromMe: false,
    sender: PEOPLE.maya.id,
    text: 'Flight confirmation saved! Landing in Lisbon at 12:40 local time ✈️',
    starred: true,
    timestamp: ts(2024, 10, 3, 21, 15),
  });
  addEvent({
    chat: 8,
    fromMe: false,
    sender: PEOPLE.clara.id,
    type: TYPE.IMAGE,
    media: MEDIA.imgLisbon,
    text: 'Golden afternoon views over the old town!',
    caption: 'Golden afternoon views over the old town!',
    starred: true,
    timestamp: ts(2024, 10, 5, 17, 50),
  });
  addEvent({
    chat: 8,
    fromMe: true,
    type: TYPE.VIDEO,
    media: MEDIA.vidLisbon,
    text: 'Still can’t believe how peaceful Sintra was before the crowds arrived.',
    caption: 'Still can’t believe how peaceful Sintra was before the crowds arrived.',
    timestamp: ts(2024, 10, 6, 19, 20),
  });
  addEvent({
    chat: 8,
    fromMe: false,
    sender: PEOPLE.samir.id,
    text: 'Best weekend trip ever. Archiving this chat until Lisbon Round 2!',
    timestamp: ts(2024, 10, 12, 14, 10),
  });

  // --- CHAT 9: UNSAVED CONTACT (+1 555 019 8842, archived) ---
  const courierMsgs = [
    [false, 'Hi! This is Alex from Maple Leaf Delivery. We have your bookshelf scheduled for delivery today between 1 and 3pm.', ts(2025, 11, 4, 8, 20)],
    [true, 'Thanks for the heads up! Please ring buzzer #402 when you arrive.', ts(2025, 11, 4, 8, 25)],
    [false, 'Will do, see you shortly.', ts(2025, 11, 4, 13, 12)],
    [false, 'Delivered to the lobby as requested. Have a great afternoon!', ts(2025, 11, 4, 13, 44)],
    [true, 'Got it, thank you so much!', ts(2025, 11, 4, 13, 48)],
  ];
  for (const [fromMe, text, t] of courierMsgs) {
    addEvent({
      chat: 9,
      fromMe,
      sender: fromMe ? null : PEOPLE.courier.id,
      text,
      timestamp: t,
    });
  }

  // Sort ALL events globally by timestamp so _id order matches chronological order!
  allEvents.sort((a, b) => a.timestamp - b.timestamp);

  // Insert everything in a single transaction
  const insertMsg = db.prepare(`
    INSERT INTO message (
      chat_row_id, from_me, key_id, sender_jid_row_id, status,
      broadcast, recipient_count, participant_hash, origination_flags, origin,
      timestamp, received_timestamp, receipt_server_timestamp,
      message_type, text_data, starred, lookup_tables, sort_id, message_add_on_flags
    ) VALUES (?, ?, ?, ?, ?, 0, 0, NULL, 0, 0, ?, ?, ?, ?, ?, ?, 0, ?, 0)
  `);

  const insertMedia = db.prepare(`
    INSERT INTO message_media (
      message_row_id, file_path, width, height, media_name, mime_type, file_size, media_caption
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertThumb = db.prepare(`
    INSERT INTO message_thumbnail (message_row_id, thumbnail) VALUES (?, ?)
  `);

  const insertQuoted = db.prepare(`
    INSERT INTO message_quoted (
      message_row_id, from_me, timestamp, message_type, text_data, key_id, sender_jid_row_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertQuotedMedia = db.prepare(`
    INSERT INTO message_quoted_media (
      message_row_id, file_path, width, height, thumbnail
    ) VALUES (?, ?, ?, ?, ?)
  `);

  const insertSystem = db.prepare(`
    INSERT INTO message_system (message_row_id, action_type) VALUES (?, ?)
  `);

  const insertChat = db.prepare(`
    INSERT INTO chat_view (
      _id, jid_row_id, subject, sort_timestamp, created_timestamp, archived, display_message_row_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const lastMsgByChat = new Map();

  const tx = db.transaction(() => {
    let sortId = 1;
    for (const ev of allEvents) {
      const info = insertMsg.run(
        ev.chat_row_id,
        ev.from_me,
        ev.key_id,
        ev.sender_jid_row_id,
        ev.status,
        ev.timestamp,
        ev.timestamp + 1200,
        ev.timestamp + 600,
        ev.message_type,
        ev.text_data,
        ev.starred,
        sortId++,
      );
      const rowId = Number(info.lastInsertRowid);
      ev._id = rowId;
      lastMsgByChat.set(ev.chat_row_id, { id: rowId, timestamp: ev.timestamp });

      if (ev.media) {
        insertMedia.run(
          rowId,
          ev.media.file_path,
          ev.media.width,
          ev.media.height,
          ev.media.media_name,
          ev.media.mime_type,
          ev.media.file_size,
          ev.media_caption,
        );
      }

      if (ev.thumbnail) {
        insertThumb.run(rowId, ev.thumbnail);
      }

      if (ev.quoteRef) {
        const q = ev.quoteRef;
        insertQuoted.run(
          rowId,
          q.from_me,
          q.timestamp,
          q.message_type,
          q.text_data,
          q.key_id,
          q.sender_jid_row_id,
        );
        if (q.media) {
          const qThumb =
            q.message_type === TYPE.IMAGE ? readThumbBuffer(q.media.file_path) : null;
          insertQuotedMedia.run(
            rowId,
            q.media.file_path,
            q.media.width,
            q.media.height,
            qThumb,
          );
        }
      }

      if (ev.action_type !== null) {
        insertSystem.run(rowId, ev.action_type);
      }
    }

    for (const chat of CHATS) {
      const last = lastMsgByChat.get(chat.id);
      insertChat.run(
        chat.id,
        chat.jid,
        chat.subject,
        last ? last.timestamp : chat.created,
        chat.created,
        chat.archived,
        last ? last.id : null,
      );
    }

    // Create indexes for fast queries
    db.exec(`
      CREATE INDEX idx_message_chat_id ON message(chat_row_id, _id);
      CREATE INDEX idx_message_chat_ts ON message(chat_row_id, timestamp);
      CREATE INDEX idx_message_chat_key ON message(chat_row_id, key_id);
      CREATE INDEX idx_message_starred ON message(starred);
      CREATE INDEX idx_message_timestamp ON message(timestamp);
    `);
  });

  tx();
  db.exec('VACUUM;');
  db.close();

  console.log(`Generated ${DB_PATH} (${allEvents.length} messages across ${CHATS.length} chats)`);
}

writeContactsCsv();
console.log(`Generated ${CONTACTS_PATH}`);
buildDatabase();
