#!/usr/bin/env node
/**
 * Deterministic demo database & contacts generator for WhatsApp Backup Explorer.
 * Produces a 100% synthetic, privacy-safe SQLite database (demo/Files/msgstore.db)
 * and Google Contacts CSV (demo/Files/contacts.csv) covering EVERY feature
 * supported by the application:
 *   - 25 chats (direct, groups, communities, channels, archived, unsaved + LID push names)
 *   - Reactions, edited messages, pinned messages, forwarded/frequently forwarded, ephemeral
 *   - Polls with multi-user votes, Events with RSVPs, Locations & Live Locations, vCards
 *   - In-chat Call Logs & global Calls View (voice, video, missed, group calls)
 *   - Photo Albums, View-Once media, Video Notes, Voice Notes with waveforms & transcriptions
 *   - Rich Link Previews, Structured @Mentions, Template/Business cards, Admin-Revoked
 *   - Archived WhatsApp Statuses (photo, video, colorful text stories)
 *   - Chat Info Drawer (group participants, roles, past members, pinned messages)
 *   - Labels, Starred messages, On This Day (365/365 days), Timeline, Stats, Export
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
const THUMBS_PATH = path.join(__dirname, 'thumbnails.json');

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

const TYPE = {
  TEXT: 0,
  IMAGE: 1,
  AUDIO: 2,
  VIDEO: 3,
  CONTACT: 4,
  LOCATION: 5,
  SYSTEM: 7,
  CALL: 8,
  FILE: 9,
  MISSED_CALL: 10,
  GIF: 13,
  MULTI_CONTACT: 14,
  DELETED: 15,
  LIVE_LOCATION: 16,
  STICKER: 20,
  TEMPLATE_TEXT: 27,
  VIEW_ONCE_IMAGE: 42,
  VIEW_ONCE_VIDEO: 43,
  ADMIN_REVOKED: 64,
  POLL: 66,
  VIDEO_NOTE: 81,
  VIEW_ONCE_AUDIO: 82,
  CALL_LOG: 90,
  EVENT: 92,
  ALBUM: 99,
};

const ACTION_TYPE = {
  GROUP_SUBJECT_CHANGED: 1,
  GROUP_USER_LEFT: 5,
  CHANGE_GROUP_ICON: 6,
  CHANGE_STATUS: 11,
  ADDED_YOU: 12,
  GROUP_PROMOTED_ADMIN: 15,
  CODE_CHANGED: 18,
  GROUP_JOINED_VIA_LINK: 20,
  EPHEMERAL_CHANGED: 56,
  DEVICE_CHANGED: 57,
  MESSAGES_ARE_ENCRYPTED: 67,
  LINKED_GROUP_CALL: 70,
  EVENT_UPDATED: 129,
};

const STATUS = {
  READ: 0,
  SERVER: 4,
  DEVICE: 5,
  CONTROL: 6,
  READ_BY_RECIPIENT: 13,
  PLAYED: 16,
};

// Strictly fictional contacts using reserved NANP 555-01xx range
const PEOPLE = {
  maya: { id: 1, name: 'Maya Lin', phone: '15550101001', lidId: 101 },
  samir: { id: 2, name: 'Samir Patel', phone: '15550101002', lidId: 102 },
  clara: { id: 3, name: 'Clara Morales', phone: '15550101003' },
  theo: { id: 4, name: 'Theo Novak', phone: '15550101004' },
  hannah: { id: 5, name: 'Hannah Okafor', phone: '15550101005' },
  david: { id: 6, name: 'David Chen', phone: '15550101006' },
  mom: { id: 7, name: 'Mom', phone: '15550101007' },
  dad: { id: 8, name: 'Dad', phone: '15550101008' },
  elena: { id: 9, name: 'Elena Rostova', phone: '15550101009' },
  marcus: { id: 10, name: 'Marcus Vance', phone: '15550101010' },
  priya: { id: 11, name: 'Priya Nair', phone: '15550101011' },
  lucas: { id: 12, name: 'Lucas Weber', phone: '15550101012' },
  sofia: { id: 13, name: 'Sofia Rossi', phone: '15550101013' },
  noah: { id: 14, name: 'Noah Bennett', phone: '15550101014' },
  // Intentionally NOT in contacts.csv: one gets a LID push name, one stays raw +number
  courier: { id: 15, name: null, phone: '15550198842' },
  bikeshop: { id: 16, name: null, phone: '15550194417', lidId: 116, pushName: 'Spoke & Wheel Bike Shop' },
};

const GROUPS = {
  hikers: { id: 30, raw: '120363000000000001@g.us', server: 'g.us', subject: 'Weekend Hikers 🏔️' },
  apt4b: { id: 31, raw: '120363000000000002@g.us', server: 'g.us', subject: 'Apartment 4B' },
  bookclub: { id: 32, raw: '120363000000000003@g.us', server: 'g.us', subject: 'Book Club 📚' },
  sprint: { id: 33, raw: '120363000000000004@g.us', server: 'g.us', subject: 'Design Sprint Crew' },
  coffee: { id: 34, raw: '120363000000000005@g.us', server: 'g.us', subject: 'Coffee & Bakeries ☕' },
  family: { id: 35, raw: '120363000000000006@g.us', server: 'g.us', subject: 'Family Sunday Dinner 🍝' },
  boardgames: { id: 36, raw: '120363000000000007@g.us', server: 'g.us', subject: 'Board Game Night 🎲' },
  cycling: { id: 37, raw: '120363000000000008@g.us', server: 'g.us', subject: 'Cycling Crew 🚴' },
  photowalk: { id: 38, raw: '120363000000000009@g.us', server: 'g.us', subject: 'Photo Walkers 📷' },
  lisbon: { id: 39, raw: '120363000000000010@g.us', server: 'g.us', subject: 'Lisbon Trip 2024 🇵🇹' },
  tokyo: { id: 40, raw: '120363000000000011@g.us', server: 'g.us', subject: 'Tokyo Planning 2025 🇯🇵' },
  alumni: { id: 41, raw: '120363000000000012@g.us', server: 'g.us', subject: 'Old Office Alumni' },
  community: { id: 42, raw: '120363000000000013@g.us', server: 'g.us', subject: 'City Outdoors Community 🌲' },
  channel: { id: 43, raw: '120363000000000014@newsletter', server: 'newsletter', subject: 'Trail Conditions Weekly' },
  statusBroadcast: { id: 44, raw: 'status@broadcast', server: 'broadcast', subject: null },
};

const THUMBS = {};
if (fs.existsSync(THUMBS_PATH)) {
  const raw = JSON.parse(fs.readFileSync(THUMBS_PATH, 'utf-8'));
  for (const [k, b64] of Object.entries(raw)) {
    THUMBS[k] = Buffer.from(b64, 'base64');
  }
}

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
    media_duration: fallback.media_duration ?? 0,
    page_count: fallback.page_count ?? 0,
    transcription: fallback.transcription ?? null,
    thumbKey: fallback.thumbKey ?? null,
  };
}

const MEDIA = {
  imgCoffee: mediaInfo('Media/WhatsApp Images/IMG-20261128-WA0001.jpg', { width: 1080, height: 806, mime_type: 'image/jpeg', thumbKey: 'coffee' }),
  imgHikeHero: mediaInfo('Media/WhatsApp Images/IMG-20261120-WA0002.jpg', { width: 1080, height: 806, mime_type: 'image/jpeg', thumbKey: 'hike' }),
  imgRidge: mediaInfo('Media/WhatsApp Images/IMG-20240618-WA0001.jpg', { width: 900, height: 600, mime_type: 'image/jpeg', thumbKey: 'hike' }),
  imgSnow: mediaInfo('Media/WhatsApp Images/IMG-20240712-WA0002.jpg', { width: 900, height: 600, mime_type: 'image/jpeg', thumbKey: 'hike' }),
  imgLisbon: mediaInfo('Media/WhatsApp Images/IMG-20241005-WA0003.jpg', { width: 900, height: 600, mime_type: 'image/jpeg', thumbKey: 'lisbon' }),
  imgFood: mediaInfo('Media/WhatsApp Images/IMG-20250321-WA0004.jpg', { width: 900, height: 600, mime_type: 'image/jpeg', thumbKey: 'food' }),
  imgBooks: mediaInfo('Media/WhatsApp Images/IMG-20250514-WA0005.jpg', { width: 900, height: 600, mime_type: 'image/jpeg', thumbKey: 'books' }),
  imgValley: mediaInfo('Media/WhatsApp Images/IMG-20250809-WA0006.jpg', { width: 900, height: 600, mime_type: 'image/jpeg', thumbKey: 'hike' }),
  imgDog: mediaInfo('Media/WhatsApp Images/IMG-20260211-WA0007.jpg', { width: 700, height: 900, mime_type: 'image/jpeg', thumbKey: 'dog' }),
  imgForest: mediaInfo('Media/WhatsApp Images/IMG-20260622-WA0008.jpg', { width: 900, height: 600, mime_type: 'image/jpeg', thumbKey: 'hike' }),
  vidHike: mediaInfo('Media/WhatsApp Video/VID-20261115-WA0001.mp4', { width: 640, height: 480, mime_type: 'video/mp4', media_duration: 4, thumbKey: 'hike' }),
  vidLisbon: mediaInfo('Media/WhatsApp Video/VID-20260714-WA0002.mp4', { width: 640, height: 426, mime_type: 'video/mp4', media_duration: 4, thumbKey: 'lisbon' }),
  gifCoffee: mediaInfo('Media/WhatsApp Animated Gifs/VID-20261122-WA0001.mp4', { width: 400, height: 300, mime_type: 'video/mp4', media_duration: 3, thumbKey: 'coffee' }),
  gifDog: mediaInfo('Media/WhatsApp Animated Gifs/VID-20261005-WA0002.mp4', { width: 320, height: 400, mime_type: 'video/mp4', media_duration: 3, thumbKey: 'dog' }),
  pttCafe: mediaInfo('Media/WhatsApp Voice Notes/PTT-20261127-WA0001.ogg', {
    mime_type: 'audio/ogg; codecs=opus',
    media_duration: 4,
    transcription: 'Hey! Just grabbed us a table by the window at the corner cafe. No rush at all, see you in ten!',
  }),
  pttHike: mediaInfo('Media/WhatsApp Voice Notes/PTT-20261110-WA0002.ogg', {
    mime_type: 'audio/ogg; codecs=opus',
    media_duration: 5,
    transcription: 'Quick update for Saturday’s hike — the trailhead parking fills up early, so let’s aim to meet around eight thirty.',
  }),
  pttMom: mediaInfo('Media/WhatsApp Voice Notes/PTT-20260918-WA0003.ogg', {
    mime_type: 'audio/ogg; codecs=opus',
    media_duration: 4,
    transcription: 'Happy birthday! Hope you’re having the best day, can’t wait to celebrate this weekend.',
  }),
  stkCoffee: mediaInfo('Media/WhatsApp Stickers/STK-20261125-WA0001.webp', { width: 512, height: 512, mime_type: 'image/webp' }),
  stkCat: mediaInfo('Media/WhatsApp Stickers/STK-20261118-WA0002.webp', { width: 512, height: 512, mime_type: 'image/webp' }),
  docLisbon: mediaInfo('Media/WhatsApp Documents/Lisbon_Itinerary_2024.pdf', { mime_type: 'application/pdf', media_name: 'Lisbon_Itinerary_2024.pdf', page_count: 1 }),
  docPacking: mediaInfo('Media/WhatsApp Documents/Trail_Packing_List.csv', { mime_type: 'text/csv', media_name: 'Trail_Packing_List.csv', page_count: 1 }),
  docBooks: mediaInfo('Media/WhatsApp Documents/Book_Club_Reading_List.txt', { mime_type: 'text/plain', media_name: 'Book_Club_Reading_List.txt', page_count: 1 }),
};

function makeWaveform(seedOffset) {
  const buf = Buffer.alloc(64);
  for (let i = 0; i < 64; i++) {
    const wave = Math.sin((i + seedOffset) * 0.45) * 0.5 + 0.5;
    const env = Math.sin((i / 63) * Math.PI);
    buf[i] = Math.max(8, Math.min(98, Math.round((18 + wave * 75) * (0.35 + 0.65 * env))));
  }
  return buf;
}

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

function ts(year, month, day, hour = 10, minute = 0, second = 0) {
  return new Date(year, month - 1, day, hour, minute, second).getTime();
}

const DIRECT_THREADS = [
  [
    { who: 'other', text: 'Morning! Did you end up trying that new espresso roast?' },
    { who: 'me', text: 'Yes!! Made a pour-over at 7:30' },
    { who: 'me', text: 'Way smoother than the last bag, zero bitterness.', gapSec: 18 },
    { who: 'other', text: 'Nice, I am grabbing a bag on my way home then', quote: 1 },
    { who: 'me', text: 'Get the washed Ethiopian one if they still have it!' },
  ],
  [
    { who: 'other', text: 'Are we still on for Thursday dinner?' },
    { who: 'me', text: '100%, I booked a table at 7:30 by the window.' },
    { who: 'other', text: 'Perfect 🙌 should I bring anything or just myself?' },
    { who: 'me', text: 'Just yourself and an appetite — their flatbread is unreal' },
    { who: 'other', text: 'Say no more 😂' },
  ],
  [
    { who: 'me', text: 'Just walked past the corner bakery and they have warm cardamom buns' },
    { who: 'other', text: 'WAIT' },
    { who: 'other', text: 'Grab two please, I will owe you forever 🙏', gapSec: 12 },
    { who: 'me', text: 'Already in the bag!', quote: 1 },
    { who: 'other', text: '🎉' },
  ],
  [
    { who: 'other', text: 'How did the presentation go today?' },
    { who: 'me', text: 'Way better than expected!' },
    { who: 'me', text: 'Nobody even asked about slide 14 😂', gapSec: 20 },
    { who: 'other', text: 'Hahaha all that midnight rehearsing paid off!', quote: 1 },
    { who: 'me', text: 'Never again though, starting two days earlier next time.' },
    { who: 'other', text: 'We both know that is a lie 😅' },
  ],
  [
    {
      who: 'other',
      text: 'Sending you that Sunday playlist I was talking about: https://example.com/playlists/sunday-morning',
      thumb: 'coffee',
      linkPreview: {
        url: 'https://example.com/playlists/sunday-morning',
        title: 'Sunday Morning Acoustic & Lo-Fi',
        description: 'Warm indie folk and mellow instrumentals for slow coffee mornings.',
      },
    },
    { who: 'me', text: 'Ooh nice, putting this on while I make pancakes.' },
    { who: 'other', text: 'Track 4 is the one I mentioned in the car!', quote: 2 },
    { who: 'me', text: 'Just got to it — instant favorite.' },
  ],
  [
    { who: 'me', text: 'Did you see the sunset tonight? Unreal colors.' },
    { who: 'other', text: 'Right?! The whole sky turned bright pink for like ten minutes.' },
    { who: 'me', text: 'Tried taking a photo from the balcony but phone cameras never do it justice.' },
    { who: 'other', text: 'Same, it always looks weirdly orange on screen.' },
  ],
  [
    { who: 'other', text: 'Quick favor — do you still have my spare bike pump?' },
    { who: 'me', text: 'Yep, hanging right by the front door.' },
    { who: 'me', text: 'Swing by anytime after 5 today!', gapSec: 25 },
    { who: 'other', text: 'Lifesaver, I will text when I am 10 mins away.', quote: 1 },
  ],
  [
    { who: 'other', text: 'Finished that show you recommended in literally two nights' },
    { who: 'me', text: 'Hahaha told you the cliffhanger in episode 3 was unfair!' },
    { who: 'other', text: 'I was supposed to sleep at 11 and suddenly it was 2am', quote: 1 },
    { who: 'me', text: 'Season 2 drops in the spring so at least the wait isn’t too long.' },
    { who: 'other', text: 'Count me in for a watch party when it does 🍿' },
  ],
  [
    { who: 'me', text: 'Coffee walk before lunch?' },
    { who: 'other', text: 'Give me 15 minutes to wrap up this email and I am in.' },
    { who: 'me', text: 'Cool, meeting at the bench by the park entrance.' },
    { who: 'other', text: 'Omw now!' },
  ],
  [
    { who: 'other', text: 'Rainy afternoon = mandatory ramen weather' },
    { who: 'me', text: 'You read my mind' },
    { who: 'me', text: 'The spicy miso spot on 4th? Around 6:30?', gapSec: 15 },
    { who: 'other', text: 'Deal. First one there grabs a booth.', quote: 1 },
  ],
  [
    {
      who: 'me',
      text: 'Found a tiny used bookstore two blocks from the station: https://example.com/places/cedar-books',
      thumb: 'books',
      linkPreview: {
        url: 'https://example.com/places/cedar-books',
        title: 'Cedar Street Used Books & Prints',
        description: 'Independent neighborhood bookshop with rare sci-fi, travelogues, and vintage maps.',
      },
    },
    { who: 'other', text: 'Dangerous information for both of our shelves 📚' },
    { who: 'other', text: 'Do they have a good sci-fi section?', gapSec: 22 },
    { who: 'me', text: 'Two whole floor-to-ceiling walls of vintage paperbacks!', quote: 1 },
    { who: 'other', text: 'Okay Saturday afternoon plan is officially set.' },
  ],
  [
    { who: 'other', text: 'Just got back from a 6km run and my legs feel like jelly' },
    { who: 'me', text: 'At least you went! I stared at my running shoes for 20 minutes and made tea instead.' },
    { who: 'other', text: 'Honestly tea sounds like the smarter life choice today 😂', quote: 1 },
    { who: 'me', text: 'Zero regrets.' },
  ],
  [
    {
      who: 'me',
      text: 'Wait did you see this recipe for crispy roasted chickpeas? https://example.com/recipes/crispy-chickpeas',
      thumb: 'food',
      linkPreview: {
        url: 'https://example.com/recipes/crispy-chickpeas',
        title: 'Extra-Crispy Smoked Paprika Chickpeas',
        description: 'A 25-minute oven snack that stays crunchy even the next day.',
      },
    },
    { who: 'other', text: 'Ohhh adding smoked paprika to that immediately.' },
    { who: 'me', text: 'Dry them super well with a towel first or they steam instead of crisping!' },
    { who: 'other', text: 'Noted, saving this for movie night.' },
  ],
  [
    { who: 'other', text: 'Random thought: remember that little cafe in Lisbon with the blue tiles?' },
    { who: 'me', text: 'Every single time I drink an espresso!' },
    { who: 'me', text: 'Still dreaming about those warm pasteis de nata.', gapSec: 19 },
    { who: 'other', text: 'We really need to plan a reunion trip back there.', quote: 1 },
  ],
];

const GROUP_THREADS_OUTDOORS = [
  [
    { who: 0, text: 'Trail report says the upper ridge is completely dry now!' },
    { who: 1, text: 'Awesome, no gaiters needed this weekend then.' },
    { who: 2, text: 'What elevation gain are we looking at for the full loop?', quote: 2 },
    { who: 0, text: 'About 780m over 13km — super steady grade though.' },
    { who: 'me', text: 'Count me in! Bringing extra trail mix and a thermos of coffee.' },
    { who: 1, text: '🙌' },
  ],
  [
    { who: 2, text: 'Who is driving up on Saturday? I can fit three people plus packs.' },
    { who: 0, text: 'Claiming shotgun! I will handle the playlist.' },
    { who: 'me', text: 'I can take one of the back seats if there is still room!', quote: 2 },
    { who: 2, text: 'Done! Picking everyone up near the station at 7:45am.' },
    { who: 1, text: 'I will meet you all at the trailhead parking lot around 8:30.' },
  ],
  [
    {
      who: 1,
      text: 'Just spotted a new 12km loop near Cedar Creek: https://example.com/trails/cedar-creek',
      thumb: 'hike',
      linkPreview: {
        url: 'https://example.com/trails/cedar-creek',
        title: 'Cedar Creek Alpine Loop — 12.4 km',
        description: 'Moderate ridge loop with panoramic lake overlook and shaded pine descent.',
      },
    },
    { who: 0, text: 'Look at that ridge line 😍' },
    { who: 'me', text: 'Adding that to our shortlist for next month!', quote: 2 },
    { who: 2, text: 'Is it dog-friendly? Might bring Barnaby along.' },
    { who: 1, text: 'Yep, on-leash the whole way!' },
  ],
  [
    { who: 0, text: 'Sunrise was totally worth the 6am alarm today' },
    { who: 'me', text: '10/10 views, even if my knees disagree right now 😅' },
    { who: 2, text: 'Post-hike burgers in town?', quote: 1 },
    { who: 1, text: 'Already looking up the menu.' },
    { who: 0, text: 'See you all there in 20!' },
  ],
];

const GROUP_THREADS_HOME = [
  [
    { who: 0, text: 'Heads up, the building water shutoff is tomorrow from 10 to 11am.' },
    { who: 1, text: 'Thanks for the reminder, filling the kettle tonight.' },
    { who: 'me', text: 'Good catch — would have definitely tried to shower at 10:05 😂', quote: 2 },
    { who: 0, text: 'Every single time haha' },
  ],
  [
    { who: 1, text: 'Picked up dish soap, paper towels, and oat milk!' },
    { who: 0, text: 'Legend! Put it on Splitwise whenever you get a sec.' },
    { who: 'me', text: 'Thanks!! I will grab coffee beans and olive oil tomorrow.', quote: 2 },
    { who: 1, text: 'Awesome, we are set for the week.' },
  ],
  [
    { who: 0, text: 'Anyone want leftover veggie curry? Made way too much.' },
    { who: 'me', text: 'YES PLEASE!! Saving me from cooking tonight.' },
    { who: 1, text: 'Same if there is still a bowl left 🙏', quote: 2 },
    { who: 0, text: 'Plenty for everyone, it is in the glass container on the top shelf!' },
  ],
  [
    { who: 0, text: 'Should we do a quick balcony plant rescue this Sunday?' },
    { who: 1, text: 'Definitely, the basil is looking super dramatic again 🌿' },
    { who: 'me', text: 'I can pick up fresh potting soil on Saturday morning.', quote: 2 },
    { who: 0, text: 'Perfect, iced coffee + repotting session.' },
  ],
];

const GROUP_THREADS_HOBBY = [
  [
    { who: 0, text: 'Halfway through this month’s pick and I genuinely cannot put it down.' },
    { who: 1, text: 'Same! That twist in chapter 9 completely caught me off guard.' },
    { who: 'me', text: 'No spoilers!! I am still on chapter 7 😅', quote: 1 },
    { who: 2, text: 'Hurry up, we have so much to unpack on Wednesday!' },
    { who: 0, text: 'Bringing tea and lemon cake for everyone.' },
  ],
  [
    {
      who: 1,
      text: 'Found a great interview with the author: https://example.com/books/author-interview',
      thumb: 'books',
      linkPreview: {
        url: 'https://example.com/books/author-interview',
        title: 'Inside the Worldbuilding of Sea of Tranquility',
        description: 'A conversation on time loops, architecture, and quiet sci-fi storytelling.',
      },
    },
    { who: 0, text: 'Bookmarking this for after I finish the last two chapters!' },
    { who: 'me', text: 'The part about how she outlined the ending is wild.', quote: 2 },
    { who: 2, text: 'Okay now I definitely need to finish it tonight.' },
  ],
  [
    { who: 2, text: 'Who is hosting next week? My table can fit 6 easily.' },
    { who: 0, text: 'I vote your place! I will bring snacks.' },
    { who: 'me', text: 'Works for me — 7pm sharp?', quote: 2 },
    { who: 1, text: '7pm works! Might be 10 mins late depending on the train.' },
  ],
];

const GROUP_THREADS_WORK = [
  [
    { who: 0, text: 'Pushed the updated dark mode contrast tweaks to staging.' },
    { who: 1, text: 'Just checked it out — sidebar dividers look way cleaner now!' },
    { who: 'me', text: 'Love how crisp the timestamps look on dark bubbles.', quote: 2 },
    { who: 2, text: 'Ship it 🚀' },
  ],
  [
    { who: 2, text: 'Quick 15-min sync at 2pm to review the export modal?' },
    {
      who: 0,
      text: 'Works for me — sharing the clickable prototype link beforehand: https://example.com/proto/export',
      thumb: 'coffee',
      linkPreview: {
        url: 'https://example.com/proto/export',
        title: 'Chat Export Modal — Interactive Prototype',
        description: 'Markdown, JSON, and standalone HTML export options with date filters.',
      },
    },
    { who: 'me', text: 'Added two tiny notes on date-range validation.', quote: 1 },
    { who: 1, text: 'Saw those, super helpful. See you all at 2!' },
  ],
  [
    { who: 1, text: 'All integration checks are green after the latest merge ✅' },
    { who: 0, text: 'Nice!! Zero flaky tests this week.' },
    { who: 'me', text: 'Celebratory coffee run at 3?', quote: 1 },
    { who: 2, text: 'Count me in.' },
  ],
];

const GROUP_THREADS_FAMILY = [
  [
    { who: 0, text: 'Sunday dinner at 5pm this week! Thinking baked ziti and garlic bread.' },
    { who: 1, text: 'I am bringing the big Caesar salad and sparkling water.' },
    { who: 'me', text: 'I will pick up tiramisu from the Italian bakery on the way!', quote: 2 },
    { who: 0, text: 'Perfect!! See everyone at 5 ❤️' },
  ],
  [
    { who: 1, text: 'Looked through our old summer photo album today, what a great trip.' },
    { who: 0, text: 'We really need to book a cabin weekend again this year.' },
    { who: 'me', text: 'Let’s compare calendars on Sunday!', quote: 1 },
    { who: 1, text: 'Already looking at places near the lake.' },
  ],
];

const PHOTO_BANK = [
  { media: MEDIA.imgCoffee, captions: ['Morning latte art check ☕', 'Best cappuccino in the neighborhood!', 'Much-needed afternoon espresso break', 'Saturday pastry + coffee ritual 🥐'] },
  { media: MEDIA.imgHikeHero, captions: ['Golden hour over the alpine lake!', 'That view made the climb 100% worth it', 'Stop #3 along the ridge trail 🏔️', 'Zero filter needed today'] },
  { media: MEDIA.imgRidge, captions: ['Finally above the treeline!', 'Quick snack break overlooking the ridge', 'Crisp mountain air hits different'] },
  { media: MEDIA.imgSnow, captions: ['First dusting of snow on the peaks ❄️', 'Winter trail views from this morning', 'Glad I packed the warm gloves!'] },
  { media: MEDIA.imgLisbon, captions: ['Warm afternoon light over the rooftops', 'Wandering these side streets all day', 'Golden hour walk before dinner'] },
  { media: MEDIA.imgFood, captions: ['Sunday brunch spread is ready!', 'Attempted homemade pasta from scratch 🍝', 'Tonight’s dinner turned out way better than expected!'] },
  { media: MEDIA.imgBooks, captions: ['Current nightstand reading stack 📚', 'Weekend haul from the used bookstore', 'Finally starting this one tonight!'] },
  { media: MEDIA.imgValley, captions: ['River valley from mile 6', 'Stopped here for lunch — could stay all day', 'Cloud shadows moving across the canyon'] },
  { media: MEDIA.imgDog, captions: ['Made a very good friend at the park today 🐾', 'Look at this face!!', 'Neighborhood dog inspection passed 10/10'] },
  { media: MEDIA.imgForest, captions: ['Quiet pine trail right after the rain 🌲', 'Smelled like cedar the entire hike', 'Morning fog rolling through the trees'] },
];

const SINGLE_EMOJIS = ['🎉', '😂', '❤️', '🔥', '🙌', '☕', '😍', '👏', '🥰', '🚀'];
const REACTION_EMOJIS = ['❤️', '😂', '👍', '🔥', '😮', '🙌', '🙏', '🎉'];

function buildDatabase() {
  fs.mkdirSync(FILES_DIR, { recursive: true });
  for (const ext of ['', '-wal', '-shm']) {
    const p = DB_PATH + ext;
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = DELETE');

  // Full schema matching every query in src/controllers/*.js and src/models/*.js
  db.exec(`
    CREATE TABLE jid (
      _id INTEGER PRIMARY KEY,
      user TEXT,
      server TEXT,
      raw_string TEXT
    );
    CREATE TABLE jid_map (
      lid_row_id INTEGER PRIMARY KEY,
      jid_row_id INTEGER NOT NULL
    );
    CREATE TABLE lid_display_name (
      lid_row_id INTEGER PRIMARY KEY,
      display_name TEXT,
      username TEXT
    );
    CREATE TABLE chat (
      _id INTEGER PRIMARY KEY,
      jid_row_id INTEGER NOT NULL,
      subject TEXT,
      sort_timestamp INTEGER NOT NULL DEFAULT 0,
      created_timestamp INTEGER NOT NULL DEFAULT 0,
      archived INTEGER NOT NULL DEFAULT 0,
      hidden INTEGER NOT NULL DEFAULT 0,
      group_type INTEGER NOT NULL DEFAULT 0,
      ephemeral_expiration INTEGER NOT NULL DEFAULT 0,
      group_member_count INTEGER NOT NULL DEFAULT 0,
      display_message_row_id INTEGER
    );
    CREATE VIEW chat_view AS SELECT * FROM chat;

    CREATE TABLE community_chat (
      chat_row_id INTEGER PRIMARY KEY
    );
    CREATE TABLE labels (
      _id INTEGER PRIMARY KEY,
      label_name TEXT NOT NULL,
      color_id INTEGER NOT NULL DEFAULT 0,
      type INTEGER NOT NULL DEFAULT 0,
      hidden INTEGER NOT NULL DEFAULT 0,
      sort_id INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE labeled_jid (
      label_id INTEGER NOT NULL,
      jid_row_id INTEGER NOT NULL,
      PRIMARY KEY (label_id, jid_row_id)
    );
    CREATE TABLE group_participant_user (
      group_jid_row_id INTEGER NOT NULL,
      user_jid_row_id INTEGER NOT NULL,
      rank INTEGER NOT NULL DEFAULT 0,
      add_timestamp INTEGER,
      join_method INTEGER DEFAULT 0,
      label TEXT
    );
    CREATE TABLE group_past_participant_user (
      group_jid_row_id INTEGER NOT NULL,
      user_jid_row_id INTEGER NOT NULL,
      timestamp INTEGER,
      reason INTEGER DEFAULT 0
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
      media_caption TEXT,
      media_duration INTEGER DEFAULT 0,
      page_count INTEGER DEFAULT 0,
      is_animated_sticker INTEGER DEFAULT 0,
      raw_transcription_text TEXT,
      first_viewed_timestamp INTEGER DEFAULT 0
    );
    CREATE TABLE audio_data (
      message_row_id INTEGER PRIMARY KEY,
      waveform BLOB,
      transcription_status INTEGER DEFAULT 0
    );
    CREATE TABLE message_thumbnail (
      message_row_id INTEGER PRIMARY KEY,
      thumbnail BLOB
    );
    CREATE TABLE message_text (
      message_row_id INTEGER PRIMARY KEY,
      url TEXT,
      page_title TEXT,
      description TEXT,
      preview_type INTEGER DEFAULT 0,
      background_color INTEGER,
      text_color INTEGER
    );
    CREATE TABLE message_mentions (
      _id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_row_id INTEGER NOT NULL,
      jid_row_id INTEGER NOT NULL,
      display_name TEXT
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
      thumbnail BLOB,
      media_name TEXT
    );
    CREATE TABLE message_quoted_location (
      message_row_id INTEGER PRIMARY KEY,
      place_name TEXT,
      latitude REAL,
      longitude REAL
    );
    CREATE TABLE message_quoted_vcard (
      message_row_id INTEGER PRIMARY KEY,
      vcard TEXT
    );
    CREATE TABLE message_quoted_text (
      message_row_id INTEGER PRIMARY KEY,
      page_title TEXT,
      url TEXT
    );
    CREATE TABLE message_quoted_mentions (
      _id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_row_id INTEGER NOT NULL,
      jid_row_id INTEGER NOT NULL
    );

    CREATE TABLE message_add_on (
      _id INTEGER PRIMARY KEY AUTOINCREMENT,
      chat_row_id INTEGER NOT NULL,
      from_me INTEGER NOT NULL DEFAULT 0,
      sender_jid_row_id INTEGER,
      timestamp INTEGER NOT NULL,
      parent_message_row_id INTEGER NOT NULL
    );
    CREATE TABLE message_add_on_reaction (
      message_add_on_row_id INTEGER PRIMARY KEY,
      reaction TEXT NOT NULL
    );
    CREATE TABLE message_add_on_pin_in_chat (
      message_add_on_row_id INTEGER PRIMARY KEY,
      pin_in_chat_state INTEGER NOT NULL DEFAULT 1,
      sender_timestamp INTEGER NOT NULL
    );
    CREATE TABLE message_edit_info (
      message_row_id INTEGER PRIMARY KEY,
      edited_timestamp INTEGER NOT NULL
    );
    CREATE TABLE message_forwarded (
      message_row_id INTEGER PRIMARY KEY,
      forward_score INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE message_ephemeral (
      message_row_id INTEGER PRIMARY KEY,
      duration INTEGER NOT NULL,
      expire_timestamp INTEGER NOT NULL,
      keep_in_chat INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE bot_message_info (
      message_row_id INTEGER PRIMARY KEY,
      model_type TEXT,
      message_disclaimer TEXT
    );
    CREATE TABLE newsletter_message (
      message_row_id INTEGER PRIMARY KEY,
      view_count INTEGER DEFAULT 0,
      forwards_count INTEGER DEFAULT 0,
      comments_count INTEGER DEFAULT 0
    );

    CREATE TABLE message_poll (
      message_row_id INTEGER PRIMARY KEY,
      selectable_options_count INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE message_poll_option (
      _id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_row_id INTEGER NOT NULL,
      option_name TEXT NOT NULL,
      vote_total INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE message_add_on_poll_vote (
      message_add_on_row_id INTEGER PRIMARY KEY
    );
    CREATE TABLE message_add_on_poll_vote_selected_option (
      message_add_on_row_id INTEGER NOT NULL,
      message_poll_option_id INTEGER NOT NULL
    );

    CREATE TABLE message_event (
      message_row_id INTEGER PRIMARY KEY,
      is_canceled INTEGER NOT NULL DEFAULT 0,
      name TEXT NOT NULL,
      description TEXT,
      location_latitude REAL,
      location_longitude REAL,
      location_name TEXT,
      location_address TEXT,
      join_link TEXT,
      start_time INTEGER,
      end_time INTEGER
    );
    CREATE TABLE message_add_on_event_response (
      message_add_on_row_id INTEGER PRIMARY KEY,
      response INTEGER NOT NULL,
      extra_guest_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE message_location (
      message_row_id INTEGER PRIMARY KEY,
      latitude REAL,
      longitude REAL,
      place_name TEXT,
      place_address TEXT,
      url TEXT,
      live_location_share_duration INTEGER,
      live_location_final_latitude REAL,
      live_location_final_longitude REAL
    );
    CREATE TABLE message_vcard (
      _id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_row_id INTEGER NOT NULL,
      vcard TEXT NOT NULL
    );

    CREATE TABLE call_log (
      _id INTEGER PRIMARY KEY AUTOINCREMENT,
      jid_row_id INTEGER NOT NULL,
      from_me INTEGER NOT NULL DEFAULT 0,
      timestamp INTEGER NOT NULL,
      video_call INTEGER NOT NULL DEFAULT 0,
      duration INTEGER NOT NULL DEFAULT 0,
      call_result INTEGER NOT NULL DEFAULT 5,
      call_type INTEGER NOT NULL DEFAULT 0,
      group_jid_row_id INTEGER DEFAULT 0
    );
    CREATE TABLE call_log_participant_v2 (
      _id INTEGER PRIMARY KEY AUTOINCREMENT,
      call_log_row_id INTEGER NOT NULL,
      jid_row_id INTEGER NOT NULL,
      call_result INTEGER NOT NULL DEFAULT 5
    );
    CREATE TABLE message_call_log (
      message_row_id INTEGER PRIMARY KEY,
      call_log_row_id INTEGER NOT NULL
    );

    CREATE TABLE message_album (
      message_row_id INTEGER PRIMARY KEY,
      image_count INTEGER NOT NULL DEFAULT 0,
      video_count INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE message_association (
      parent_message_row_id INTEGER NOT NULL,
      child_message_row_id INTEGER NOT NULL,
      association_type INTEGER NOT NULL
    );
    CREATE TABLE message_view_once_media (
      message_row_id INTEGER PRIMARY KEY,
      state INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE message_template (
      message_row_id INTEGER PRIMARY KEY,
      content_text_data TEXT,
      footer_text_data TEXT
    );
    CREATE TABLE message_template_button (
      _id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_row_id INTEGER NOT NULL,
      text_data TEXT,
      extra_data TEXT
    );
    CREATE TABLE message_ui_elements (
      _id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_row_id INTEGER NOT NULL,
      element_type INTEGER,
      element_content TEXT,
      description TEXT,
      footer_text TEXT,
      button_text TEXT
    );
    CREATE TABLE message_revoked (
      message_row_id INTEGER PRIMARY KEY,
      admin_jid_row_id INTEGER,
      revoke_timestamp INTEGER
    );

    CREATE TABLE message_system (
      message_row_id INTEGER PRIMARY KEY,
      action_type INTEGER NOT NULL
    );
    CREATE TABLE message_system_group (
      message_row_id INTEGER PRIMARY KEY,
      is_me_joined INTEGER DEFAULT 0
    );
    CREATE TABLE message_system_value_change (
      message_row_id INTEGER PRIMARY KEY,
      old_data TEXT
    );
    CREATE TABLE message_system_chat_participant (
      message_row_id INTEGER NOT NULL,
      user_jid_row_id INTEGER NOT NULL
    );
    CREATE TABLE message_system_device_change (
      message_row_id INTEGER PRIMARY KEY,
      device_added_count INTEGER DEFAULT 0,
      device_removed_count INTEGER DEFAULT 0
    );
    CREATE TABLE message_system_event_updates (
      message_row_id INTEGER PRIMARY KEY,
      event_name TEXT
    );
    CREATE TABLE message_system_linked_group_call (
      message_row_id INTEGER PRIMARY KEY,
      is_video_call INTEGER DEFAULT 0
    );

    CREATE TABLE status_message_info (
      message_row_id INTEGER PRIMARY KEY,
      has_embedded_music INTEGER DEFAULT 0,
      is_group_status INTEGER DEFAULT 0
    );
  `);

  // Insert JIDs, LID maps, and LID display names
  const insertJid = db.prepare('INSERT INTO jid (_id, user, server, raw_string) VALUES (?, ?, ?, ?)');
  const insertJidMap = db.prepare('INSERT INTO jid_map (lid_row_id, jid_row_id) VALUES (?, ?)');
  const insertLidName = db.prepare('INSERT INTO lid_display_name (lid_row_id, display_name, username) VALUES (?, ?, ?)');

  for (const person of Object.values(PEOPLE)) {
    insertJid.run(person.id, person.phone, 's.whatsapp.net', `${person.phone}@s.whatsapp.net`);
    if (person.lidId) {
      insertJid.run(person.lidId, `lid_${person.id}`, 'lid', `lid_${person.id}@lid`);
      insertJidMap.run(person.lidId, person.id);
      if (person.pushName) {
        insertLidName.run(person.lidId, person.pushName, null);
      }
    }
  }
  for (const grp of Object.values(GROUPS)) {
    insertJid.run(grp.id, grp.raw.split('@')[0], grp.server, grp.raw);
  }

  // Labels
  db.exec(`
    INSERT INTO labels (_id, label_name, color_id, type, hidden, sort_id) VALUES
      (1, 'Close Friends', 1, 0, 0, 1),
      (2, 'Outdoors', 2, 0, 0, 2),
      (3, 'Travel', 3, 0, 0, 3),
      (4, 'Work', 4, 0, 0, 4);
  `);
  const insertLabelJid = db.prepare('INSERT INTO labeled_jid (label_id, jid_row_id) VALUES (?, ?)');
  insertLabelJid.run(1, PEOPLE.maya.lidId);
  insertLabelJid.run(1, PEOPLE.samir.lidId);
  insertLabelJid.run(1, GROUPS.apt4b.id);
  insertLabelJid.run(2, GROUPS.hikers.id);
  insertLabelJid.run(2, GROUPS.cycling.id);
  insertLabelJid.run(3, GROUPS.lisbon.id);
  insertLabelJid.run(3, GROUPS.tokyo.id);
  insertLabelJid.run(4, GROUPS.sprint.id);

  // 25 chats + hidden status broadcast container
  const CHATS = [
    { id: 1, jid: PEOPLE.maya.lidId, subject: null, archived: 0, created: ts(2022, 1, 10, 9, 0), kind: 'direct', other: PEOPLE.maya.lidId, sessions: 160, endDate: ts(2026, 11, 29, 11, 0) },
    { id: 2, jid: GROUPS.hikers.id, subject: GROUPS.hikers.subject, archived: 0, created: ts(2022, 3, 5, 11, 0), kind: 'group', pool: GROUP_THREADS_OUTDOORS, members: [PEOPLE.maya, PEOPLE.samir, PEOPLE.clara, PEOPLE.theo, PEOPLE.lucas], pastMembers: [PEOPLE.noah], sessions: 115, endDate: ts(2026, 11, 28, 19, 0) },
    { id: 3, jid: GROUPS.apt4b.id, subject: GROUPS.apt4b.subject, archived: 0, created: ts(2022, 6, 1, 14, 0), kind: 'group', pool: GROUP_THREADS_HOME, members: [PEOPLE.clara, PEOPLE.david, PEOPLE.sofia], pastMembers: [PEOPLE.marcus], sessions: 82, endDate: ts(2026, 11, 27, 20, 0) },
    { id: 4, jid: GROUPS.bookclub.id, subject: GROUPS.bookclub.subject, archived: 0, created: ts(2022, 9, 10, 18, 0), kind: 'group', pool: GROUP_THREADS_HOBBY, members: [PEOPLE.hannah, PEOPLE.maya, PEOPLE.clara, PEOPLE.samir, PEOPLE.priya], sessions: 68, endDate: ts(2026, 11, 26, 21, 0) },
    { id: 5, jid: PEOPLE.mom.id, subject: null, archived: 0, created: ts(2022, 1, 2, 10, 0), kind: 'direct', other: PEOPLE.mom.id, sessions: 62, endDate: ts(2026, 11, 25, 19, 0) },
    { id: 6, jid: PEOPLE.samir.lidId, subject: null, archived: 0, created: ts(2022, 2, 18, 12, 0), kind: 'direct', other: PEOPLE.samir.lidId, sessions: 56, endDate: ts(2026, 11, 26, 16, 0) },
    { id: 7, jid: GROUPS.sprint.id, subject: GROUPS.sprint.subject, archived: 0, ephemeral: 604800, created: ts(2023, 4, 3, 9, 30), kind: 'group', pool: GROUP_THREADS_WORK, members: [PEOPLE.hannah, PEOPLE.david, PEOPLE.theo, PEOPLE.priya], sessions: 52, endDate: ts(2026, 11, 23, 17, 0) },
    { id: 8, jid: GROUPS.coffee.id, subject: GROUPS.coffee.subject, archived: 0, created: ts(2023, 1, 15, 10, 0), kind: 'group', pool: GROUP_THREADS_HOBBY, members: [PEOPLE.maya, PEOPLE.elena, PEOPLE.sofia, PEOPLE.samir], sessions: 44, endDate: ts(2026, 11, 24, 14, 0) },
    { id: 9, jid: GROUPS.family.id, subject: GROUPS.family.subject, archived: 0, created: ts(2022, 2, 1, 17, 0), kind: 'group', pool: GROUP_THREADS_FAMILY, members: [PEOPLE.mom, PEOPLE.dad, PEOPLE.sofia], sessions: 42, endDate: ts(2026, 11, 22, 18, 0) },
    { id: 10, jid: PEOPLE.clara.id, subject: null, archived: 0, created: ts(2022, 5, 12, 11, 0), kind: 'direct', other: PEOPLE.clara.id, sessions: 36, endDate: ts(2026, 11, 21, 15, 0) },
    { id: 11, jid: GROUPS.boardgames.id, subject: GROUPS.boardgames.subject, archived: 0, created: ts(2023, 7, 8, 19, 0), kind: 'group', pool: GROUP_THREADS_HOBBY, members: [PEOPLE.david, PEOPLE.marcus, PEOPLE.noah, PEOPLE.elena], sessions: 32, endDate: ts(2026, 11, 19, 22, 0) },
    { id: 12, jid: PEOPLE.theo.id, subject: null, archived: 0, created: ts(2022, 8, 19, 13, 0), kind: 'direct', other: PEOPLE.theo.id, sessions: 28, endDate: ts(2026, 11, 17, 11, 0) },
    { id: 13, jid: GROUPS.cycling.id, subject: GROUPS.cycling.subject, archived: 0, created: ts(2023, 5, 1, 8, 0), kind: 'group', pool: GROUP_THREADS_OUTDOORS, members: [PEOPLE.lucas, PEOPLE.marcus, PEOPLE.samir], sessions: 26, endDate: ts(2026, 11, 14, 10, 0) },
    { id: 14, jid: PEOPLE.hannah.id, subject: null, archived: 0, created: ts(2023, 2, 4, 15, 0), kind: 'direct', other: PEOPLE.hannah.id, sessions: 22, endDate: ts(2026, 11, 12, 16, 0) },
    { id: 15, jid: GROUPS.photowalk.id, subject: GROUPS.photowalk.subject, archived: 0, created: ts(2023, 10, 12, 9, 0), kind: 'group', pool: GROUP_THREADS_OUTDOORS, members: [PEOPLE.elena, PEOPLE.noah, PEOPLE.maya, PEOPLE.priya], sessions: 20, endDate: ts(2026, 11, 8, 17, 0) },
    { id: 16, jid: PEOPLE.david.id, subject: null, archived: 0, created: ts(2022, 11, 3, 16, 0), kind: 'direct', other: PEOPLE.david.id, sessions: 18, endDate: ts(2026, 11, 4, 13, 0) },
    { id: 17, jid: PEOPLE.elena.id, subject: null, archived: 0, created: ts(2023, 6, 20, 12, 0), kind: 'direct', other: PEOPLE.elena.id, sessions: 14, endDate: ts(2026, 10, 28, 18, 0) },
    { id: 18, jid: PEOPLE.marcus.id, subject: null, archived: 0, created: ts(2024, 1, 9, 14, 0), kind: 'direct', other: PEOPLE.marcus.id, sessions: 12, endDate: ts(2026, 10, 15, 19, 0) },
    { id: 19, jid: PEOPLE.bikeshop.lidId, subject: null, archived: 0, created: ts(2025, 4, 10, 9, 0), kind: 'custom', sessions: 0, endDate: ts(2026, 9, 12, 15, 0) },
    { id: 20, jid: GROUPS.lisbon.id, subject: GROUPS.lisbon.subject, archived: 1, created: ts(2024, 5, 15, 19, 0), kind: 'group', pool: GROUP_THREADS_OUTDOORS, members: [PEOPLE.maya, PEOPLE.clara, PEOPLE.samir], sessions: 18, endDate: ts(2024, 10, 12, 14, 0) },
    { id: 21, jid: GROUPS.tokyo.id, subject: GROUPS.tokyo.subject, archived: 1, created: ts(2025, 1, 12, 18, 0), kind: 'group', pool: GROUP_THREADS_HOBBY, members: [PEOPLE.maya, PEOPLE.theo, PEOPLE.elena, PEOPLE.noah], sessions: 14, endDate: ts(2025, 6, 20, 20, 0) },
    { id: 22, jid: GROUPS.alumni.id, subject: GROUPS.alumni.subject, archived: 1, created: ts(2022, 4, 1, 12, 0), kind: 'group', pool: GROUP_THREADS_WORK, members: [PEOPLE.marcus, PEOPLE.priya, PEOPLE.lucas], sessions: 10, endDate: ts(2024, 12, 18, 17, 0) },
    { id: 23, jid: PEOPLE.courier.id, subject: null, archived: 1, created: ts(2025, 11, 4, 8, 15), kind: 'custom', sessions: 0, endDate: ts(2025, 11, 4, 13, 48) },
    { id: 24, jid: GROUPS.community.id, subject: GROUPS.community.subject, archived: 0, groupType: 1, isCommunity: true, created: ts(2024, 2, 1, 9, 0), kind: 'group', pool: GROUP_THREADS_OUTDOORS, members: [PEOPLE.maya, PEOPLE.samir, PEOPLE.clara, PEOPLE.theo, PEOPLE.lucas, PEOPLE.elena], sessions: 10, endDate: ts(2026, 11, 16, 12, 0) },
    { id: 25, jid: GROUPS.channel.id, subject: GROUPS.channel.subject, archived: 0, created: ts(2025, 1, 5, 8, 0), kind: 'custom', sessions: 0, endDate: ts(2026, 11, 25, 8, 0) },
    { id: 26, jid: GROUPS.statusBroadcast.id, subject: null, archived: 0, hidden: 1, created: ts(2026, 11, 1, 8, 0), kind: 'status', sessions: 0, endDate: ts(2026, 11, 29, 9, 0) },
  ];

  // Populate group_participant_user & group_past_participant_user
  const insertGroupMember = db.prepare(`
    INSERT INTO group_participant_user (group_jid_row_id, user_jid_row_id, rank, add_timestamp, join_method, label)
    VALUES (?, ?, ?, ?, 0, ?)
  `);
  const insertPastMember = db.prepare(`
    INSERT INTO group_past_participant_user (group_jid_row_id, user_jid_row_id, timestamp, reason)
    VALUES (?, ?, ?, ?)
  `);
  for (const chat of CHATS) {
    if (chat.members) {
      chat.members.forEach((m, idx) => {
        const rank = idx === 0 ? 2 : idx === 1 ? 1 : 0;
        insertGroupMember.run(chat.jid, m.lidId || m.id, rank, chat.created, idx === 0 ? 'Organizer' : null);
      });
    }
    if (chat.pastMembers) {
      for (const pm of chat.pastMembers) {
        insertPastMember.run(chat.jid, pm.id, chat.created + 180 * 86400 * 1000, 1);
      }
    }
  }

  const allEvents = [];
  let keyCounter = 30000;
  const nextKey = () => `DEMOKEY${(keyCounter++).toString(16).toUpperCase()}`;

  function addEvent(ev) {
    const key_id = ev.key_id || nextKey();
    const record = {
      chat_row_id: ev.chat,
      from_me: ev.fromMe ? 1 : 0,
      key_id,
      sender_jid_row_id: ev.sender ?? null,
      status: ev.status ?? STATUS.READ,
      timestamp: ev.timestamp,
      message_type: ev.type ?? TYPE.TEXT,
      text_data: ev.text ?? null,
      starred: ev.starred ? 1 : 0,
      media: ev.media ?? null,
      media_caption: ev.caption ?? null,
      thumbnail: ev.thumbnail ?? null,
      linkPreview: ev.linkPreview ?? null,
      bgColor: ev.bgColor ?? null,
      quoteRef: ev.quoteRef ?? null,
      action_type: ev.actionType ?? null,
      systemExtras: ev.systemExtras ?? null,
      reactions: ev.reactions ? [...ev.reactions] : [],
      editedTs: ev.editedTs ?? null,
      pinnedTs: ev.pinnedTs ?? null,
      forwardScore: ev.forwardScore ?? null,
      ephemeral: ev.ephemeral ?? null,
      mentions: ev.mentions ?? null,
      poll: ev.poll ?? null,
      event: ev.event ?? null,
      location: ev.location ?? null,
      vcards: ev.vcards ?? null,
      callSpec: ev.callSpec ?? null,
      albumItems: ev.albumItems ?? null,
      viewOnceState: ev.viewOnceState ?? null,
      template: ev.template ?? null,
      revokedBy: ev.revokedBy ?? null,
      newsletter: ev.newsletter ?? null,
      isStatusPost: ev.isStatusPost ?? false,
      statusMusic: ev.statusMusic ?? false,
    };
    allEvents.push(record);
    return record;
  }

  // System encryption banners & rich group events
  for (const chat of CHATS) {
    if (chat.hidden) continue;
    addEvent({
      chat: chat.id,
      fromMe: true,
      status: STATUS.CONTROL,
      actionType: ACTION_TYPE.MESSAGES_ARE_ENCRYPTED,
      timestamp: chat.created,
    });
    if (chat.kind === 'group' && chat.members?.length) {
      addEvent({
        chat: chat.id,
        fromMe: true,
        sender: chat.members[0].id,
        status: STATUS.CONTROL,
        actionType: ACTION_TYPE.ADDED_YOU,
        systemExtras: { is_me_joined: 1 },
        timestamp: chat.created + 60000,
      });
      if (rand() < 0.7) {
        addEvent({
          chat: chat.id,
          fromMe: true,
          sender: pick(chat.members).id,
          status: STATUS.CONTROL,
          actionType: ACTION_TYPE.CHANGE_GROUP_ICON,
          timestamp: chat.created + 300000,
        });
      }
    }
  }
  addEvent({
    chat: 2,
    fromMe: true,
    sender: PEOPLE.clara.id,
    status: STATUS.CONTROL,
    actionType: ACTION_TYPE.GROUP_SUBJECT_CHANGED,
    text: 'Weekend Hikers 🏔️',
    systemExtras: { old_data: 'Saturday Trail Crew' },
    timestamp: ts(2024, 5, 2, 18, 20),
  });
  addEvent({
    chat: 2,
    fromMe: true,
    sender: PEOPLE.maya.lidId,
    status: STATUS.CONTROL,
    actionType: ACTION_TYPE.GROUP_PROMOTED_ADMIN,
    systemExtras: { participants: [PEOPLE.samir.lidId] },
    timestamp: ts(2024, 7, 10, 14, 0),
  });
  addEvent({
    chat: 2,
    fromMe: true,
    sender: PEOPLE.noah.id,
    status: STATUS.CONTROL,
    actionType: ACTION_TYPE.GROUP_USER_LEFT,
    systemExtras: { participants: [PEOPLE.noah.id] },
    timestamp: ts(2024, 9, 4, 19, 15),
  });
  addEvent({
    chat: 3,
    fromMe: true,
    sender: PEOPLE.david.id,
    status: STATUS.CONTROL,
    actionType: ACTION_TYPE.CODE_CHANGED,
    timestamp: ts(2025, 2, 14, 15, 10),
  });
  addEvent({
    chat: 7,
    fromMe: true,
    sender: PEOPLE.hannah.id,
    status: STATUS.CONTROL,
    actionType: ACTION_TYPE.EPHEMERAL_CHANGED,
    text: '7 days',
    timestamp: ts(2025, 3, 1, 10, 0),
  });

  // Helper to emit a natural multi-turn session
  function emitSession(chat, startTs) {
    const pool = chat.kind === 'direct' ? DIRECT_THREADS : chat.pool;
    const thread = pick(pool);
    let curTs = startTs;
    const emitted = [];

    for (const step of thread) {
      const fromMe = step.who === 'me';
      let sender = null;
      if (!fromMe) {
        if (chat.kind === 'direct') {
          sender = chat.other;
        } else {
          const m = chat.members[step.who % chat.members.length];
          sender = m.lidId || m.id;
        }
      }
      const quoteRef = step.quote && emitted.length >= step.quote ? emitted[emitted.length - step.quote] : null;
      const reactions = [];
      if (rand() < 0.085) {
        const reactorFromMe = !fromMe && rand() < 0.5;
        const reactorSender = reactorFromMe ? null : chat.kind === 'direct' ? chat.other : pick(chat.members).id;
        reactions.push({ emoji: pick(REACTION_EMOJIS), fromMe: reactorFromMe, sender: reactorSender, timestamp: curTs + randInt(15, 90) * 1000 });
        if (chat.kind === 'group' && rand() < 0.35) {
          reactions.push({ emoji: pick(REACTION_EMOJIS), fromMe: false, sender: pick(chat.members).id, timestamp: curTs + randInt(95, 220) * 1000 });
        }
      }

      const ev = addEvent({
        chat: chat.id,
        fromMe,
        sender,
        text: step.text,
        quoteRef,
        thumbnail: step.thumb ? THUMBS[step.thumb] : null,
        linkPreview: step.linkPreview ?? null,
        reactions,
        editedTs: rand() < 0.01 ? curTs + randInt(30, 180) * 1000 : null,
        forwardScore: rand() < 0.008 ? (rand() < 0.3 ? 5 : 1) : null,
        ephemeral: chat.ephemeral ? { duration: chat.ephemeral, expireTs: curTs + chat.ephemeral * 1000 } : null,
        timestamp: curTs,
      });
      emitted.push(ev);
      curTs += (step.gapSec ?? randInt(35, 360)) * 1000;
    }

    const r = rand();
    const lastEv = emitted[emitted.length - 1];
    const reactFromMe = !lastEv.from_me;
    const reactSender = reactFromMe ? null : chat.kind === 'direct' ? chat.other : pick(chat.members).id;

    if (r < 0.16) {
      const pItem = pick(PHOTO_BANK);
      const caption = pick(pItem.captions);
      const photoEv = addEvent({
        chat: chat.id,
        fromMe: reactFromMe,
        sender: reactSender,
        type: TYPE.IMAGE,
        media: pItem.media,
        text: caption,
        caption,
        starred: rand() < 0.05,
        reactions: rand() < 0.45 ? [{ emoji: pick(['❤️', '😍', '🔥']), fromMe: !reactFromMe, sender: reactFromMe ? (chat.kind === 'direct' ? chat.other : pick(chat.members).id) : null, timestamp: curTs + 120000 }] : [],
        timestamp: curTs + randInt(40, 240) * 1000,
      });
      if (rand() < 0.52) {
        const replyFromMe = !reactFromMe;
        const replySender = replyFromMe ? null : chat.kind === 'direct' ? chat.other : pick(chat.members).id;
        addEvent({
          chat: chat.id,
          fromMe: replyFromMe,
          sender: replySender,
          text: pick(['Love this shot!! 😍', 'So good!!', 'Wait where is this?!', 'Frame-worthy honestly 🙌', 'Okay I am officially jealous haha']),
          quoteRef: photoEv,
          timestamp: photoEv.timestamp + randInt(30, 180) * 1000,
        });
      }
    } else if (r < 0.195) {
      addEvent({ chat: chat.id, fromMe: reactFromMe, sender: reactSender, type: TYPE.GIF, media: rand() < 0.55 ? MEDIA.gifCoffee : MEDIA.gifDog, timestamp: curTs + randInt(25, 120) * 1000 });
    } else if (r < 0.225) {
      addEvent({ chat: chat.id, fromMe: reactFromMe, sender: reactSender, type: TYPE.STICKER, media: rand() < 0.5 ? MEDIA.stkCoffee : MEDIA.stkCat, timestamp: curTs + randInt(20, 90) * 1000 });
    } else if (r < 0.245) {
      const pttEv = addEvent({ chat: chat.id, fromMe: reactFromMe, sender: reactSender, type: TYPE.AUDIO, media: pick([MEDIA.pttCafe, MEDIA.pttHike, MEDIA.pttMom]), timestamp: curTs + randInt(30, 150) * 1000 });
      if (rand() < 0.4) {
        const replyFromMe = !reactFromMe;
        const replySender = replyFromMe ? null : chat.kind === 'direct' ? chat.other : pick(chat.members).id;
        addEvent({ chat: chat.id, fromMe: replyFromMe, sender: replySender, text: pick(['Sounds good, just listened!', 'Haha totally agree with you', 'Got it, see you then!']), quoteRef: pttEv, timestamp: pttEv.timestamp + randInt(40, 180) * 1000 });
      }
    } else if (r < 0.26) {
      const cap = pick(['Quick clip from today!', 'Look at this view 🎥', 'Short panoramic clip before sunset']);
      addEvent({ chat: chat.id, fromMe: reactFromMe, sender: reactSender, type: TYPE.VIDEO, media: rand() < 0.6 ? MEDIA.vidHike : MEDIA.vidLisbon, text: cap, caption: cap, timestamp: curTs + randInt(45, 200) * 1000 });
    } else if (r < 0.272) {
      addEvent({ chat: chat.id, fromMe: reactFromMe, sender: reactSender, type: TYPE.DELETED, text: null, timestamp: curTs + randInt(20, 90) * 1000 });
    } else if (r < 0.285 && chat.kind === 'group') {
      const target = pick(chat.members);
      addEvent({
        chat: chat.id,
        fromMe: reactFromMe,
        sender: reactSender,
        text: `Hey @${target.phone} what do you think?`,
        mentions: [{ jid: target.lidId || target.id, name: target.name }],
        timestamp: curTs + randInt(30, 140) * 1000,
      });
    } else if (r < 0.31) {
      addEvent({ chat: chat.id, fromMe: reactFromMe, sender: reactSender, text: pick(SINGLE_EMOJIS), timestamp: curTs + randInt(15, 60) * 1000 });
    }
  }

  for (const chat of CHATS) {
    if (!chat.sessions) continue;
    const span = chat.endDate - chat.created - 48 * 3600 * 1000;
    for (let i = 0; i < chat.sessions; i++) {
      const frac = (i + rand() * 0.85) / chat.sessions;
      const baseDate = new Date(chat.created + Math.max(3600000, Math.floor(frac * span)));
      baseDate.setHours(randInt(8, 22), randInt(0, 55), randInt(0, 50));
      emitSession(chat, baseDate.getTime());
    }
  }

  // Ensure 365/365 calendar days covered for On This Day
  const coveredDays = new Set(
    allEvents
      .filter((e) => e.message_type === TYPE.TEXT && e.text_data)
      .map((e) => {
        const d = new Date(e.timestamp);
        return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }),
  );
  const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (let m = 1; m <= 12; m++) {
    for (let d = 1; d <= daysInMonth[m - 1]; d++) {
      const mmdd = `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (!coveredDays.has(mmdd)) {
        const yr = m === 12 ? 2025 : pick([2023, 2024, 2025]);
        emitSession(CHATS[0], ts(yr, m, d, randInt(9, 20), randInt(0, 50)));
      }
    }
  }

  // =========================================================================
  // HAND-CRAFTED FLAGSHIP FEATURE SHOWCASES (Recent messages in top chats!)
  // =========================================================================

  // --- CHAT 1: MAYA LIN (Main Screen Flagship Chat) ---
  const mayaOldPromise = addEvent({
    chat: 1,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    text: 'Calling it right now: one day we are going to hike that alpine lake loop at golden hour and celebrate with the best croissants in town.',
    starred: true,
    reactions: [{ emoji: '❤️', fromMe: true, sender: null, timestamp: ts(2024, 6, 15, 19, 13) }],
    timestamp: ts(2024, 6, 15, 19, 12),
  });
  addEvent({
    chat: 1,
    fromMe: true,
    text: 'Bookmarking this message so I can hold you to it!',
    quoteRef: mayaOldPromise,
    timestamp: ts(2024, 6, 15, 19, 14),
  });

  // In-chat video call & voice call with Maya
  addEvent({
    chat: 1,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    type: TYPE.CALL_LOG,
    callSpec: { peerJid: PEOPLE.maya.lidId, fromMe: false, video: true, duration: 842, result: 5 },
    timestamp: ts(2026, 11, 18, 20, 15),
  });

  // Photo Album (3 photos grouped as a WhatsApp Album!)
  const albumChild1 = addEvent({ chat: 1, fromMe: true, type: TYPE.IMAGE, media: MEDIA.imgRidge, text: 'Morning ridge views', caption: 'Morning ridge views', timestamp: ts(2026, 11, 19, 16, 10, 1) });
  const albumChild2 = addEvent({ chat: 1, fromMe: true, type: TYPE.IMAGE, media: MEDIA.imgValley, text: 'Valley overlook', caption: 'Valley overlook', timestamp: ts(2026, 11, 19, 16, 10, 2) });
  const albumChild3 = addEvent({ chat: 1, fromMe: true, type: TYPE.IMAGE, media: MEDIA.imgForest, text: 'Cedar trail back down', caption: 'Cedar trail back down', timestamp: ts(2026, 11, 19, 16, 10, 3) });
  addEvent({
    chat: 1,
    fromMe: true,
    type: TYPE.ALBUM,
    albumItems: [albumChild1, albumChild2, albumChild3],
    reactions: [{ emoji: '😍', fromMe: false, sender: PEOPLE.maya.lidId, timestamp: ts(2026, 11, 19, 16, 14) }],
    timestamp: ts(2026, 11, 19, 16, 10, 0),
  });

  // Hero Hike Photo + Cross-history 2-year quote jump
  const mayaHikePhoto = addEvent({
    chat: 1,
    fromMe: true,
    type: TYPE.IMAGE,
    media: MEDIA.imgHikeHero,
    text: 'Finally made it up to the alpine lake overlook at golden hour! Worth every single switchback.',
    caption: 'Finally made it up to the alpine lake overlook at golden hour! Worth every single switchback.',
    starred: true,
    reactions: [
      { emoji: '🔥', fromMe: false, sender: PEOPLE.maya.lidId, timestamp: ts(2026, 11, 20, 17, 43) },
      { emoji: '❤️', fromMe: true, sender: null, timestamp: ts(2026, 11, 20, 17, 44) },
    ],
    timestamp: ts(2026, 11, 20, 17, 42),
  });
  addEvent({ chat: 1, fromMe: false, sender: PEOPLE.maya.lidId, text: 'NO WAY!! Look at that turquoise water 😍', quoteRef: mayaHikePhoto, timestamp: ts(2026, 11, 20, 17, 45) });
  addEvent({ chat: 1, fromMe: true, text: 'Two years later and we actually did it! Croissants are officially next.', quoteRef: mayaOldPromise, timestamp: ts(2026, 11, 20, 17, 47) });
  addEvent({ chat: 1, fromMe: false, sender: PEOPLE.maya.lidId, text: '🎉', timestamp: ts(2026, 11, 20, 17, 48) });

  // View-Once Photo + Circular Video Note
  addEvent({ chat: 1, fromMe: false, sender: PEOPLE.maya.lidId, type: TYPE.VIEW_ONCE_IMAGE, viewOnceState: 1, text: 'Sneak peek of your birthday card!', timestamp: ts(2026, 11, 21, 13, 20) });
  addEvent({ chat: 1, fromMe: true, type: TYPE.VIDEO_NOTE, media: MEDIA.vidHike, timestamp: ts(2026, 11, 21, 15, 5) });

  // Looping GIF + Transparent Sticker
  addEvent({ chat: 1, fromMe: true, type: TYPE.GIF, media: MEDIA.gifCoffee, text: 'My brain every Sunday morning', caption: 'My brain every Sunday morning', timestamp: ts(2026, 11, 22, 9, 15) });
  addEvent({ chat: 1, fromMe: false, sender: PEOPLE.maya.lidId, type: TYPE.STICKER, media: MEDIA.stkCoffee, timestamp: ts(2026, 11, 25, 8, 52) });

  // Shared Location (Public cafe landmark) + Pinned Rich Link Preview
  addEvent({
    chat: 1,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    type: TYPE.LOCATION,
    location: {
      latitude: 47.6062,
      longitude: -122.3321,
      place_name: 'Sunlit Roastery & Bakery',
      place_address: '412 Maple Ave, Downtown',
      url: 'https://example.com/sunlit-roastery',
    },
    timestamp: ts(2026, 11, 26, 18, 25),
  });
  addEvent({
    chat: 1,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    text: 'Found the roastery we were talking about — they open at 8am on Saturdays: https://example.com/sunlit-roastery',
    thumbnail: THUMBS.coffee,
    linkPreview: {
      url: 'https://example.com/sunlit-roastery',
      title: 'Sunlit Roastery & Bakery — Artisan Coffee & Pastries',
      description: 'Small-batch single-origin espresso and laminated croissants baked fresh every morning.',
    },
    pinnedTs: ts(2026, 11, 26, 18, 35),
    starred: true,
    timestamp: ts(2026, 11, 26, 18, 30),
  });

  // Voice Note (with waveform + transcription!)
  addEvent({ chat: 1, fromMe: false, sender: PEOPLE.maya.lidId, type: TYPE.AUDIO, media: MEDIA.pttCafe, timestamp: ts(2026, 11, 27, 9, 40) });
  addEvent({ chat: 1, fromMe: true, text: 'On my way! Grabbing my camera too.', editedTs: ts(2026, 11, 27, 9, 43), timestamp: ts(2026, 11, 27, 9, 42) });

  // Shared Contact vCard
  addEvent({
    chat: 1,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    type: TYPE.CONTACT,
    vcards: [
      'BEGIN:VCARD\nVERSION:3.0\nFN:Spoke & Wheel Bike Shop\nORG:Spoke & Wheel\nTEL;TYPE=WORK:+1 555-019-4417\nEND:VCARD',
    ],
    timestamp: ts(2026, 11, 27, 14, 15),
  });

  // Featured Hero Coffee Photo at bottom of Maya's chat
  const mayaCoffeePhoto = addEvent({
    chat: 1,
    fromMe: true,
    type: TYPE.IMAGE,
    media: MEDIA.imgCoffee,
    text: 'Best Saturday morning setup ☕🥐',
    caption: 'Best Saturday morning setup ☕🥐',
    starred: true,
    reactions: [
      { emoji: '☕', fromMe: false, sender: PEOPLE.maya.lidId, timestamp: ts(2026, 11, 28, 10, 20) },
      { emoji: '❤️', fromMe: false, sender: PEOPLE.maya.lidId, timestamp: ts(2026, 11, 28, 10, 21) },
    ],
    timestamp: ts(2026, 11, 28, 10, 18),
  });
  addEvent({ chat: 1, fromMe: false, sender: PEOPLE.maya.lidId, text: 'That latte art honestly deserves a frame. Same time next weekend?', quoteRef: mayaCoffeePhoto, timestamp: ts(2026, 11, 28, 10, 24) });
  addEvent({ chat: 1, fromMe: true, text: 'Count on it! Let’s check if Samir and Clara want to join after the morning walk.', timestamp: ts(2026, 11, 29, 11, 5) });

  // --- CHAT 2: WEEKEND HIKERS (Poll, Event + RSVPs, Live Location, Group Call, Album, Mention, File, Video, Sticker) ---
  addEvent({
    chat: 2,
    fromMe: true,
    type: TYPE.POLL,
    text: 'Which trail should we hike this Saturday?',
    poll: {
      selectable: 1,
      options: [
        { name: 'Alpine Lake Loop (13 km)', voters: [{ fromMe: true }, { sender: PEOPLE.maya.lidId }, { sender: PEOPLE.samir.lidId }] },
        { name: 'Cedar Creek Ridge (12 km)', voters: [{ sender: PEOPLE.clara.id }, { sender: PEOPLE.theo.id }] },
        { name: 'Pine Valley Easy Walk (7 km)', voters: [{ sender: PEOPLE.lucas.id }] },
      ],
    },
    pinnedTs: ts(2026, 11, 11, 20, 5),
    timestamp: ts(2026, 11, 11, 20, 0),
  });
  addEvent({ chat: 2, fromMe: true, type: TYPE.FILE, media: MEDIA.docPacking, text: 'Trail_Packing_List.csv', starred: true, timestamp: ts(2026, 11, 12, 20, 5) });
  addEvent({
    chat: 2,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    type: TYPE.EVENT,
    text: 'Alpine Lake Sunrise Hike',
    event: {
      name: 'Alpine Lake Sunrise Hike',
      description: 'Carpool from North Station at 7:30am. Bring layers, 2L water, and trail snacks!',
      location_name: 'Alpine Lake Trailhead',
      location_address: 'Forest Road 42, North Lot',
      location_latitude: 47.4512,
      location_longitude: -121.4125,
      join_link: 'https://example.com/events/alpine-lake-hike',
      start_time: ts(2026, 12, 5, 7, 30),
      end_time: ts(2026, 12, 5, 14, 0),
      responses: [
        { fromMe: true, response: 1 },
        { sender: PEOPLE.maya.lidId, response: 1 },
        { sender: PEOPLE.samir.lidId, response: 1 },
        { sender: PEOPLE.clara.id, response: 1 },
        { sender: PEOPLE.theo.id, response: 2 },
      ],
    },
    timestamp: ts(2026, 11, 13, 12, 0),
  });
  addEvent({
    chat: 2,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    text: `Hey @${PEOPLE.samir.phone} and @${PEOPLE.clara.phone} — updated the carpool pickup to 8:15am sharp!`,
    mentions: [
      { jid: PEOPLE.samir.lidId, name: PEOPLE.samir.name },
      { jid: PEOPLE.clara.id, name: PEOPLE.clara.name },
    ],
    timestamp: ts(2026, 11, 13, 18, 30),
  });
  addEvent({
    chat: 2,
    fromMe: false,
    sender: PEOPLE.samir.lidId,
    type: TYPE.LIVE_LOCATION,
    location: {
      latitude: 47.4512,
      longitude: -121.4125,
      place_name: 'Heading to Trailhead Parking',
      live_location_share_duration: 3600,
    },
    timestamp: ts(2026, 11, 15, 8, 5),
  });
  const hikeVid = addEvent({
    chat: 2,
    fromMe: false,
    sender: PEOPLE.samir.lidId,
    type: TYPE.VIDEO,
    media: MEDIA.vidHike,
    text: 'Quick pan from the summit lookout! 🏔️',
    caption: 'Quick pan from the summit lookout! 🏔️',
    starred: true,
    reactions: [
      { emoji: '🔥', fromMe: true, sender: null, timestamp: ts(2026, 11, 15, 16, 12) },
      { emoji: '😍', fromMe: false, sender: PEOPLE.maya.lidId, timestamp: ts(2026, 11, 15, 16, 13) },
      { emoji: '🙌', fromMe: false, sender: PEOPLE.clara.id, timestamp: ts(2026, 11, 15, 16, 14) },
    ],
    timestamp: ts(2026, 11, 15, 16, 10),
  });
  addEvent({ chat: 2, fromMe: false, sender: PEOPLE.clara.id, text: 'So glad we caught that golden light!', quoteRef: hikeVid, timestamp: ts(2026, 11, 15, 16, 18) });
  addEvent({
    chat: 2,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    type: TYPE.CALL_LOG,
    callSpec: {
      peerJid: GROUPS.hikers.id,
      groupJid: GROUPS.hikers.id,
      fromMe: false,
      video: true,
      duration: 1245,
      result: 5,
      participants: [PEOPLE.maya.lidId, PEOPLE.samir.lidId, PEOPLE.clara.id, PEOPLE.theo.id],
    },
    timestamp: ts(2026, 11, 17, 20, 0),
  });
  addEvent({ chat: 2, fromMe: false, sender: PEOPLE.theo.id, type: TYPE.STICKER, media: MEDIA.stkCat, timestamp: ts(2026, 11, 18, 12, 4) });
  addEvent({
    chat: 2,
    fromMe: false,
    sender: PEOPLE.lucas.id,
    type: TYPE.ADMIN_REVOKED,
    revokedBy: PEOPLE.maya.lidId,
    timestamp: ts(2026, 11, 24, 15, 10),
  });
  addEvent({
    chat: 2,
    fromMe: true,
    text: `Who’s in for one more autumn trail before December? Pinging @${PEOPLE.maya.phone} @${PEOPLE.theo.phone}`,
    mentions: [
      { jid: PEOPLE.maya.lidId, name: PEOPLE.maya.name },
      { jid: PEOPLE.theo.id, name: PEOPLE.theo.name },
    ],
    timestamp: ts(2026, 11, 28, 19, 40),
  });

  // --- CHAT 3: APARTMENT 4B (Pinned House Info, Forwarded Frequently, Deleted) ---
  addEvent({
    chat: 3,
    fromMe: false,
    sender: PEOPLE.clara.id,
    text: 'Saving this here so we never lose it:\nBuilding Wi-Fi: Apt4B_Fiber\nTrash pickup: Tuesday & Friday mornings\nSuper’s office hours: Mon–Fri 9–5',
    starred: true,
    pinnedTs: ts(2022, 6, 2, 16, 5),
    timestamp: ts(2022, 6, 2, 16, 0),
  });
  addEvent({
    chat: 3,
    fromMe: false,
    sender: PEOPLE.sofia.id,
    text: 'PSA from the neighborhood newsletter: street sweeping moves to Wednesday mornings starting next month!',
    forwardScore: 5, // Frequently forwarded
    timestamp: ts(2026, 11, 19, 10, 20),
  });
  addEvent({ chat: 3, fromMe: false, sender: PEOPLE.david.id, type: TYPE.DELETED, text: null, timestamp: ts(2026, 11, 21, 11, 12) });
  addEvent({ chat: 3, fromMe: false, sender: PEOPLE.david.id, text: 'Oops wrong chat! Anyway, utilities came out to $42 each this month.', timestamp: ts(2026, 11, 21, 11, 13) });
  addEvent({ chat: 3, fromMe: true, text: 'Just sent my share over. Thanks for handling it David!', timestamp: ts(2026, 11, 27, 20, 15) });

  // --- CHAT 4: BOOK CLUB (Poll + TXT doc + Event + Link Preview) ---
  addEvent({
    chat: 4,
    fromMe: false,
    sender: PEOPLE.hannah.id,
    type: TYPE.POLL,
    text: 'December Book Club pick?',
    poll: {
      selectable: 0,
      options: [
        { name: 'The Overstory — Richard Powers', voters: [{ fromMe: true }, { sender: PEOPLE.hannah.id }, { sender: PEOPLE.maya.lidId }] },
        { name: 'Piranesi — Susanna Clarke', voters: [{ sender: PEOPLE.clara.id }, { sender: PEOPLE.priya.id }] },
        { name: 'Exhalation — Ted Chiang', voters: [{ sender: PEOPLE.samir.lidId }, { fromMe: true }] },
      ],
    },
    timestamp: ts(2026, 11, 16, 19, 30),
  });
  addEvent({ chat: 4, fromMe: true, type: TYPE.FILE, media: MEDIA.docBooks, text: 'Book_Club_Reading_List.txt', starred: true, timestamp: ts(2026, 9, 4, 19, 10) });
  addEvent({
    chat: 4,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    text: 'Discussion prompts for Sea of Tranquility: https://example.com/bookclub/sea-of-tranquility',
    thumbnail: THUMBS.books,
    linkPreview: {
      url: 'https://example.com/bookclub/sea-of-tranquility',
      title: 'Sea of Tranquility — Reader Discussion Guide',
      description: '10 thoughtful questions exploring memory, simulation theory, and art across centuries.',
    },
    starred: true,
    timestamp: ts(2026, 11, 24, 18, 5),
  });
  addEvent({ chat: 4, fromMe: false, sender: PEOPLE.clara.id, text: 'Can’t wait for Wednesday! Bringing spiced apple cider.', timestamp: ts(2026, 11, 26, 21, 12) });

  // --- CHAT 5: MOM (Recipe, Voice Note, Missed Call + Answered Voice Call) ---
  addEvent({ chat: 5, fromMe: false, sender: PEOPLE.mom.id, text: 'Quick tomato sauce recipe:\n- 2 tbsp olive oil & 3 garlic cloves\n- 1 can San Marzano tomatoes\n- Pinch of salt, fresh basil, simmer 25 mins\n- Finish with a spoonful of pasta water!', starred: true, timestamp: ts(2025, 3, 21, 12, 35) });
  addEvent({ chat: 5, fromMe: false, sender: PEOPLE.mom.id, type: TYPE.AUDIO, media: MEDIA.pttMom, timestamp: ts(2026, 9, 18, 9, 5) });
  addEvent({ chat: 5, fromMe: true, text: '❤️', timestamp: ts(2026, 9, 18, 9, 12) });
  addEvent({ chat: 5, fromMe: false, sender: PEOPLE.mom.id, type: TYPE.CALL_LOG, callSpec: { peerJid: PEOPLE.mom.id, fromMe: false, video: false, duration: 0, result: 2 }, timestamp: ts(2026, 11, 22, 15, 10) });
  addEvent({ chat: 5, fromMe: true, type: TYPE.CALL_LOG, callSpec: { peerJid: PEOPLE.mom.id, fromMe: true, video: false, duration: 1520, result: 5 }, timestamp: ts(2026, 11, 22, 16, 2) });
  addEvent({ chat: 5, fromMe: true, text: 'Love you Mom! Calling you this Sunday afternoon.', timestamp: ts(2026, 11, 25, 19, 45) });

  // --- CHAT 19: SPOKE & WHEEL BIKE SHOP (LID Push Name + Business Template Message with Buttons) ---
  addEvent({ chat: 19, fromMe: true, text: 'Hi! Do you have availability this week for a basic tune-up on a gravel bike?', timestamp: ts(2026, 9, 10, 9, 15) });
  addEvent({
    chat: 19,
    fromMe: false,
    sender: PEOPLE.bikeshop.lidId,
    type: TYPE.TEMPLATE_TEXT,
    text: 'Your bike tune-up appointment is confirmed for Saturday at 10:00 AM.',
    template: {
      content: 'Appointment Confirmed — Spoke & Wheel Bike Shop\nService: Full Gravel Tune-Up & Brake Bleed\nTime: Saturday, 10:00 AM',
      footer: 'Reply anytime if you need to reschedule.',
      buttons: [
        { text: 'Confirm Appointment', extra: 'confirm_4417' },
        { text: 'Reschedule', extra: 'reschedule_4417' },
      ],
    },
    timestamp: ts(2026, 9, 10, 9, 32),
  });
  addEvent({ chat: 19, fromMe: true, text: 'Awesome, see you Saturday morning! 🚴', timestamp: ts(2026, 9, 12, 15, 0) });

  // --- CHAT 20: LISBON TRIP 2024 (Archived with PDF, Album, Video) ---
  addEvent({ chat: 20, fromMe: true, type: TYPE.FILE, media: MEDIA.docLisbon, text: 'Lisbon_Itinerary_2024.pdf', starred: true, timestamp: ts(2024, 9, 28, 18, 0) });
  addEvent({ chat: 20, fromMe: false, sender: PEOPLE.maya.lidId, text: 'Flight confirmation saved! Landing in Lisbon at 12:40 local time ✈️', starred: true, timestamp: ts(2024, 10, 3, 21, 15) });
  addEvent({ chat: 20, fromMe: true, type: TYPE.VIDEO, media: MEDIA.vidLisbon, text: 'Still can’t believe how peaceful Sintra was before the crowds arrived.', caption: 'Still can’t believe how peaceful Sintra was before the crowds arrived.', timestamp: ts(2024, 10, 6, 19, 20) });
  addEvent({ chat: 20, fromMe: false, sender: PEOPLE.samir.lidId, text: 'Best weekend trip ever. Archiving this chat until Lisbon Round 2!', timestamp: ts(2024, 10, 12, 14, 10) });

  // --- CHAT 23: UNSAVED COURIER (+1 555 019 8842, archived) ---
  const courierMsgs = [
    [false, 'Hi! This is Alex from Maple Leaf Delivery. We have your bookshelf scheduled for delivery today between 1 and 3pm.', ts(2025, 11, 4, 8, 20)],
    [true, 'Thanks for the heads up! Please ring buzzer #402 when you arrive.', ts(2025, 11, 4, 8, 25)],
    [false, 'Delivered to the lobby as requested. Have a great afternoon!', ts(2025, 11, 4, 13, 44)],
    [true, 'Got it, thank you so much!', ts(2025, 11, 4, 13, 48)],
  ];
  for (const [fromMe, text, t] of courierMsgs) {
    addEvent({ chat: 23, fromMe, sender: fromMe ? null : PEOPLE.courier.id, text, timestamp: t });
  }

  // --- CHAT 25: TRAIL CONDITIONS WEEKLY (WhatsApp Channel / Newsletter with view & forward counts) ---
  const channelPosts = [
    ['🌲 Weekly Trail Update: Upper Alpine Loop is clear of snow up to 1,800m. Morning frost possible before 9am.', MEDIA.imgHikeHero, 14280, 312, ts(2026, 11, 11, 8, 0)],
    ['🍂 Autumn Foliage Alert: Cedar Creek Valley is at peak golden color this week — bring a wide-angle lens!', MEDIA.imgValley, 18940, 520, ts(2026, 11, 18, 8, 0)],
    ['❄️ Early Winter Advisory: Microspikes recommended above 2,100m on North Ridge starting this weekend.', MEDIA.imgSnow, 22150, 645, ts(2026, 11, 25, 8, 0)],
  ];
  for (const [text, media, views, fwds, t] of channelPosts) {
    addEvent({
      chat: 25,
      fromMe: false,
      sender: GROUPS.channel.id,
      type: TYPE.IMAGE,
      media,
      text,
      caption: text,
      newsletter: { view_count: views, forwards_count: fwds, comments_count: 0 },
      reactions: [{ emoji: '👍', fromMe: true, sender: null, timestamp: t + 1800000 }],
      timestamp: t,
    });
  }

  // --- CHAT 26 (Hidden status@broadcast): ARCHIVED WHATSAPP STATUSES (Stories) ---
  const statusItems = [
    { fromMe: true, sender: null, type: TYPE.IMAGE, media: MEDIA.imgCoffee, text: 'Saturday morning fuel ☕🥐', t: ts(2026, 11, 28, 10, 25) },
    { fromMe: false, sender: PEOPLE.maya.lidId, type: TYPE.IMAGE, media: MEDIA.imgHikeHero, text: 'Golden hour at 1,900m 🏔️', music: true, t: ts(2026, 11, 27, 18, 10) },
    { fromMe: false, sender: PEOPLE.samir.lidId, type: TYPE.TEXT, text: 'Finally finished deploying v2.0 — time for a long weekend! 🚀', bgColor: 0xff1b5e20, t: ts(2026, 11, 26, 17, 45) },
    { fromMe: false, sender: PEOPLE.clara.id, type: TYPE.IMAGE, media: MEDIA.imgDog, text: 'Best coworker in the building 🐾', t: ts(2026, 11, 25, 13, 20) },
    { fromMe: false, sender: PEOPLE.hannah.id, type: TYPE.IMAGE, media: MEDIA.imgBooks, text: 'November reading stack complete 📚✨', t: ts(2026, 11, 24, 20, 15) },
    { fromMe: false, sender: PEOPLE.theo.id, type: TYPE.VIDEO, media: MEDIA.vidHike, text: 'Summit breeze 🌬️', music: true, t: ts(2026, 11, 22, 16, 40) },
    { fromMe: false, sender: PEOPLE.mom.id, type: TYPE.IMAGE, media: MEDIA.imgFood, text: 'Sunday family brunch table is set ❤️', t: ts(2026, 11, 21, 12, 5) },
    { fromMe: false, sender: PEOPLE.elena.id, type: TYPE.TEXT, text: 'Hot take: cardamom buns > cinnamon rolls. Discuss.', bgColor: 0xff4a148c, t: ts(2026, 11, 20, 9, 30) },
  ];
  for (const st of statusItems) {
    addEvent({
      chat: 26,
      fromMe: st.fromMe,
      sender: st.sender,
      type: st.type,
      media: st.media ?? null,
      text: st.text,
      caption: st.media ? st.text : null,
      bgColor: st.bgColor ?? null,
      isStatusPost: true,
      statusMusic: Boolean(st.music),
      timestamp: st.t,
    });
  }

  // Sort globally by timestamp
  allEvents.sort((a, b) => a.timestamp - b.timestamp);

  // Prepared statements
  const insertMsg = db.prepare(`
    INSERT INTO message (
      chat_row_id, from_me, key_id, sender_jid_row_id, status,
      broadcast, recipient_count, participant_hash, origination_flags, origin,
      timestamp, received_timestamp, receipt_server_timestamp,
      message_type, text_data, starred, lookup_tables, sort_id, message_add_on_flags
    ) VALUES (?, ?, ?, ?, ?, 0, 0, NULL, 0, 0, ?, ?, ?, ?, ?, ?, 0, ?, ?)
  `);
  const insertMedia = db.prepare(`
    INSERT INTO message_media (
      message_row_id, file_path, width, height, media_name, mime_type, file_size,
      media_caption, media_duration, page_count, is_animated_sticker, raw_transcription_text, first_viewed_timestamp
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0)
  `);
  const insertAudioData = db.prepare('INSERT INTO audio_data (message_row_id, waveform, transcription_status) VALUES (?, ?, ?)');
  const insertThumb = db.prepare('INSERT INTO message_thumbnail (message_row_id, thumbnail) VALUES (?, ?)');
  const insertMsgText = db.prepare('INSERT INTO message_text (message_row_id, url, page_title, description, preview_type, background_color, text_color) VALUES (?, ?, ?, ?, 0, ?, ?)');
  const insertMention = db.prepare('INSERT INTO message_mentions (message_row_id, jid_row_id, display_name) VALUES (?, ?, ?)');
  const insertQuoted = db.prepare('INSERT INTO message_quoted (message_row_id, from_me, timestamp, message_type, text_data, key_id, sender_jid_row_id) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const insertQuotedMedia = db.prepare('INSERT INTO message_quoted_media (message_row_id, file_path, width, height, thumbnail, media_name) VALUES (?, ?, ?, ?, ?, ?)');
  const insertAddOn = db.prepare('INSERT INTO message_add_on (chat_row_id, from_me, sender_jid_row_id, timestamp, parent_message_row_id) VALUES (?, ?, ?, ?, ?)');
  const insertReaction = db.prepare('INSERT INTO message_add_on_reaction (message_add_on_row_id, reaction) VALUES (?, ?)');
  const insertPin = db.prepare('INSERT INTO message_add_on_pin_in_chat (message_add_on_row_id, pin_in_chat_state, sender_timestamp) VALUES (?, 1, ?)');
  const insertEdit = db.prepare('INSERT INTO message_edit_info (message_row_id, edited_timestamp) VALUES (?, ?)');
  const insertFwd = db.prepare('INSERT INTO message_forwarded (message_row_id, forward_score) VALUES (?, ?)');
  const insertEph = db.prepare('INSERT INTO message_ephemeral (message_row_id, duration, expire_timestamp, keep_in_chat) VALUES (?, ?, ?, 0)');
  const insertNewsletter = db.prepare('INSERT INTO newsletter_message (message_row_id, view_count, forwards_count, comments_count) VALUES (?, ?, ?, ?)');
  const insertPoll = db.prepare('INSERT INTO message_poll (message_row_id, selectable_options_count) VALUES (?, ?)');
  const insertPollOpt = db.prepare('INSERT INTO message_poll_option (message_row_id, option_name, vote_total) VALUES (?, ?, ?)');
  const insertPollVote = db.prepare('INSERT INTO message_add_on_poll_vote (message_add_on_row_id) VALUES (?)');
  const insertPollVoteOpt = db.prepare('INSERT INTO message_add_on_poll_vote_selected_option (message_add_on_row_id, message_poll_option_id) VALUES (?, ?)');
  const insertEvent = db.prepare('INSERT INTO message_event (message_row_id, is_canceled, name, description, location_latitude, location_longitude, location_name, location_address, join_link, start_time, end_time) VALUES (?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const insertEventResp = db.prepare('INSERT INTO message_add_on_event_response (message_add_on_row_id, response, extra_guest_count) VALUES (?, ?, 0)');
  const insertLocation = db.prepare('INSERT INTO message_location (message_row_id, latitude, longitude, place_name, place_address, url, live_location_share_duration, live_location_final_latitude, live_location_final_longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const insertVcard = db.prepare('INSERT INTO message_vcard (message_row_id, vcard) VALUES (?, ?)');
  const insertCallLog = db.prepare('INSERT INTO call_log (jid_row_id, from_me, timestamp, video_call, duration, call_result, call_type, group_jid_row_id) VALUES (?, ?, ?, ?, ?, ?, 0, ?)');
  const insertCallParticipant = db.prepare('INSERT INTO call_log_participant_v2 (call_log_row_id, jid_row_id, call_result) VALUES (?, ?, 5)');
  const insertMsgCall = db.prepare('INSERT INTO message_call_log (message_row_id, call_log_row_id) VALUES (?, ?)');
  const insertAlbum = db.prepare('INSERT INTO message_album (message_row_id, image_count, video_count) VALUES (?, ?, ?)');
  const insertAssoc = db.prepare('INSERT INTO message_association (parent_message_row_id, child_message_row_id, association_type) VALUES (?, ?, 2)');
  const insertViewOnce = db.prepare('INSERT INTO message_view_once_media (message_row_id, state) VALUES (?, ?)');
  const insertTemplate = db.prepare('INSERT INTO message_template (message_row_id, content_text_data, footer_text_data) VALUES (?, ?, ?)');
  const insertTemplateBtn = db.prepare('INSERT INTO message_template_button (message_row_id, text_data, extra_data) VALUES (?, ?, ?)');
  const insertRevoked = db.prepare('INSERT INTO message_revoked (message_row_id, admin_jid_row_id, revoke_timestamp) VALUES (?, ?, ?)');
  const insertSystem = db.prepare('INSERT INTO message_system (message_row_id, action_type) VALUES (?, ?)');
  const insertSysGroup = db.prepare('INSERT INTO message_system_group (message_row_id, is_me_joined) VALUES (?, ?)');
  const insertSysVal = db.prepare('INSERT INTO message_system_value_change (message_row_id, old_data) VALUES (?, ?)');
  const insertSysPart = db.prepare('INSERT INTO message_system_chat_participant (message_row_id, user_jid_row_id) VALUES (?, ?)');
  const insertStatusInfo = db.prepare('INSERT INTO status_message_info (message_row_id, has_embedded_music, is_group_status) VALUES (?, ?, 0)');
  const insertChat = db.prepare(`
    INSERT INTO chat (
      _id, jid_row_id, subject, sort_timestamp, created_timestamp, archived, hidden,
      group_type, ephemeral_expiration, group_member_count, display_message_row_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertCommunity = db.prepare('INSERT INTO community_chat (chat_row_id) VALUES (?)');

  const lastMsgByChat = new Map();
  const albumParentDeferred = [];

  const tx = db.transaction(() => {
    let sortId = 1;
    let waveIdx = 1;

    for (const ev of allEvents) {
      const addOnFlags = ev.reactions.length > 0 ? 1 : 0;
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
        addOnFlags,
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
          ev.media.media_duration || 0,
          ev.media.page_count || 0,
          ev.media.transcription || null,
        );
        if (ev.message_type === TYPE.AUDIO) {
          insertAudioData.run(rowId, makeWaveform(waveIdx++), ev.media.transcription ? 2 : 0);
        }
      }

      if (ev.thumbnail) insertThumb.run(rowId, ev.thumbnail);

      if (ev.linkPreview || ev.bgColor) {
        insertMsgText.run(
          rowId,
          ev.linkPreview?.url ?? null,
          ev.linkPreview?.title ?? null,
          ev.linkPreview?.description ?? null,
          ev.bgColor ?? null,
          ev.bgColor ? 0xffffffff : null,
        );
      }

      if (ev.mentions) {
        for (const m of ev.mentions) {
          insertMention.run(rowId, m.jid, m.name);
        }
      }

      if (ev.quoteRef) {
        const q = ev.quoteRef;
        insertQuoted.run(rowId, q.from_me, q.timestamp, q.message_type, q.text_data, q.key_id, q.sender_jid_row_id);
        if (q.media) {
          const qThumb = q.media.thumbKey ? THUMBS[q.media.thumbKey] ?? null : null;
          insertQuotedMedia.run(rowId, q.media.file_path, q.media.width, q.media.height, qThumb, q.media.media_name ?? null);
        }
      }

      for (const rx of ev.reactions) {
        const ao = insertAddOn.run(ev.chat_row_id, rx.fromMe ? 1 : 0, rx.sender ?? null, rx.timestamp, rowId);
        insertReaction.run(Number(ao.lastInsertRowid), rx.emoji);
      }

      if (ev.pinnedTs) {
        const ao = insertAddOn.run(ev.chat_row_id, 1, null, ev.pinnedTs, rowId);
        insertPin.run(Number(ao.lastInsertRowid), ev.pinnedTs);
      }

      if (ev.editedTs) insertEdit.run(rowId, ev.editedTs);
      if (ev.forwardScore) insertFwd.run(rowId, ev.forwardScore);
      if (ev.ephemeral) insertEph.run(rowId, ev.ephemeral.duration, ev.ephemeral.expireTs);
      if (ev.newsletter) insertNewsletter.run(rowId, ev.newsletter.view_count, ev.newsletter.forwards_count, ev.newsletter.comments_count);

      if (ev.poll) {
        insertPoll.run(rowId, ev.poll.selectable);
        for (const opt of ev.poll.options) {
          const optRow = insertPollOpt.run(rowId, opt.name, opt.voters.length);
          const optId = Number(optRow.lastInsertRowid);
          for (const v of opt.voters) {
            const ao = insertAddOn.run(ev.chat_row_id, v.fromMe ? 1 : 0, v.sender ?? null, ev.timestamp + randInt(60, 1200) * 1000, rowId);
            const aoId = Number(ao.lastInsertRowid);
            insertPollVote.run(aoId);
            insertPollVoteOpt.run(aoId, optId);
          }
        }
      }

      if (ev.event) {
        const e = ev.event;
        insertEvent.run(
          rowId,
          e.name,
          e.description ?? null,
          e.location_latitude ?? null,
          e.location_longitude ?? null,
          e.location_name ?? null,
          e.location_address ?? null,
          e.join_link ?? null,
          e.start_time ?? null,
          e.end_time ?? null,
        );
        for (const resp of e.responses || []) {
          const ao = insertAddOn.run(ev.chat_row_id, resp.fromMe ? 1 : 0, resp.sender ?? null, ev.timestamp + randInt(120, 3600) * 1000, rowId);
          insertEventResp.run(Number(ao.lastInsertRowid), resp.response);
        }
      }

      if (ev.location) {
        const l = ev.location;
        insertLocation.run(
          rowId,
          l.latitude,
          l.longitude,
          l.place_name ?? null,
          l.place_address ?? null,
          l.url ?? null,
          l.live_location_share_duration ?? null,
          l.latitude,
          l.longitude,
        );
      }

      if (ev.vcards) {
        for (const vc of ev.vcards) insertVcard.run(rowId, vc);
      }

      if (ev.callSpec) {
        const c = ev.callSpec;
        const cl = insertCallLog.run(c.peerJid, c.fromMe ? 1 : 0, ev.timestamp, c.video ? 1 : 0, c.duration, c.result, c.groupJid || 0);
        const callId = Number(cl.lastInsertRowid);
        insertMsgCall.run(rowId, callId);
        for (const pJid of c.participants || []) {
          insertCallParticipant.run(callId, pJid);
        }
      }

      if (ev.albumItems) {
        albumParentDeferred.push({ parentId: rowId, items: ev.albumItems });
      }

      if (ev.viewOnceState !== null) {
        insertViewOnce.run(rowId, ev.viewOnceState);
      }

      if (ev.template) {
        insertTemplate.run(rowId, ev.template.content, ev.template.footer);
        for (const b of ev.template.buttons || []) {
          insertTemplateBtn.run(rowId, b.text, b.extra ?? null);
        }
      }

      if (ev.revokedBy) {
        insertRevoked.run(rowId, ev.revokedBy, ev.timestamp + 60000);
      }

      if (ev.action_type !== null) {
        insertSystem.run(rowId, ev.action_type);
        if (ev.systemExtras?.is_me_joined !== undefined) insertSysGroup.run(rowId, ev.systemExtras.is_me_joined);
        if (ev.systemExtras?.old_data) insertSysVal.run(rowId, ev.systemExtras.old_data);
        for (const pJid of ev.systemExtras?.participants || []) insertSysPart.run(rowId, pJid);
      }

      if (ev.isStatusPost) {
        insertStatusInfo.run(rowId, ev.statusMusic ? 1 : 0);
      }
    }

    // Link album children after all message _ids are assigned
    for (const al of albumParentDeferred) {
      const imgCount = al.items.filter((i) => i.message_type === TYPE.IMAGE).length;
      const vidCount = al.items.filter((i) => i.message_type === TYPE.VIDEO).length;
      insertAlbum.run(al.parentId, imgCount, vidCount);
      for (const ch of al.items) {
        insertAssoc.run(al.parentId, ch._id);
      }
    }

    // Extra call history entries for a rich global CallsView
    const extraCalls = [
      { peer: PEOPLE.maya.lidId, fromMe: 1, video: 0, dur: 412, res: 5, t: ts(2026, 11, 27, 19, 10) },
      { peer: PEOPLE.samir.lidId, fromMe: 0, video: 0, dur: 0, res: 2, t: ts(2026, 11, 25, 14, 22) },
      { peer: PEOPLE.samir.lidId, fromMe: 1, video: 0, dur: 625, res: 5, t: ts(2026, 11, 25, 14, 40) },
      { peer: GROUPS.apt4b.id, group: GROUPS.apt4b.id, fromMe: 1, video: 0, dur: 318, res: 5, t: ts(2026, 11, 20, 18, 5), parts: [PEOPLE.clara.id, PEOPLE.david.id, PEOPLE.sofia.id] },
      { peer: PEOPLE.clara.id, fromMe: 0, video: 1, dur: 940, res: 5, t: ts(2026, 11, 14, 11, 15) },
      { peer: PEOPLE.theo.id, fromMe: 0, video: 0, dur: 0, res: 4, t: ts(2026, 11, 9, 17, 50) },
      { peer: PEOPLE.mom.id, fromMe: 1, video: 1, dur: 1840, res: 5, t: ts(2026, 11, 1, 16, 0) },
      { peer: GROUPS.sprint.id, group: GROUPS.sprint.id, fromMe: 0, video: 1, dur: 710, res: 5, t: ts(2026, 10, 26, 14, 0), parts: [PEOPLE.hannah.id, PEOPLE.david.id, PEOPLE.theo.id] },
      { peer: PEOPLE.hannah.id, fromMe: 1, video: 0, dur: 295, res: 5, t: ts(2026, 10, 19, 10, 30) },
      { peer: PEOPLE.dad.id, fromMe: 0, video: 0, dur: 530, res: 5, t: ts(2026, 10, 12, 18, 15) },
      { peer: PEOPLE.david.id, fromMe: 0, video: 0, dur: 0, res: 2, t: ts(2026, 10, 4, 21, 5) },
      { peer: PEOPLE.maya.lidId, fromMe: 1, video: 1, dur: 1120, res: 5, t: ts(2026, 9, 24, 20, 0) },
    ];
    for (const c of extraCalls) {
      const cl = insertCallLog.run(c.peer, c.fromMe, c.t, c.video, c.dur, c.res, c.group || 0);
      const cid = Number(cl.lastInsertRowid);
      for (const p of c.parts || []) insertCallParticipant.run(cid, p);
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
        chat.hidden || 0,
        chat.groupType || 0,
        chat.ephemeral || 0,
        chat.members ? chat.members.length + 1 : 0,
        last ? last.id : null,
      );
      if (chat.isCommunity) insertCommunity.run(chat.id);
    }

    db.exec(`
      CREATE INDEX idx_message_chat_id ON message(chat_row_id, _id);
      CREATE INDEX idx_message_chat_ts ON message(chat_row_id, timestamp);
      CREATE INDEX idx_message_chat_key ON message(chat_row_id, key_id);
      CREATE INDEX idx_message_starred ON message(starred);
      CREATE INDEX idx_message_timestamp ON message(timestamp);
      CREATE INDEX idx_addon_parent ON message_add_on(parent_message_row_id);
      CREATE INDEX idx_addon_chat ON message_add_on(chat_row_id);
      CREATE INDEX idx_call_ts ON call_log(timestamp);
      CREATE INDEX idx_assoc_parent ON message_association(parent_message_row_id);
    `);
  });

  tx();
  db.exec('VACUUM;');
  db.close();

  console.log(`Generated ${DB_PATH} (${allEvents.length} messages across ${CHATS.length - 1} visible chats + statuses)`);
}

writeContactsCsv();
console.log(`Generated ${CONTACTS_PATH}`);
buildDatabase();
