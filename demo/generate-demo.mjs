#!/usr/bin/env node
/**
 * Deterministic demo database & contacts generator for WhatsApp Backup Explorer.
 * Produces a 100% synthetic, privacy-safe SQLite database (demo/Files/msgstore.db)
 * and Google Contacts CSV (demo/Files/contacts.csv) with realistic multi-year
 * conversation cadence, power-law chat sizes, ~14% quoted replies, bursts, and
 * full feature coverage across 23 chats and ~5,500+ messages (2022–2026).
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
  // Intentionally NOT in contacts.csv to showcase +number fallback
  courier: { id: 15, name: null, phone: '15550198842' },
  bikeshop: { id: 16, name: null, phone: '15550194417' },
};

const GROUPS = {
  hikers: { id: 30, raw: '120363000000000001@g.us', subject: 'Weekend Hikers 🏔️' },
  apt4b: { id: 31, raw: '120363000000000002@g.us', subject: 'Apartment 4B' },
  bookclub: { id: 32, raw: '120363000000000003@g.us', subject: 'Book Club 📚' },
  sprint: { id: 33, raw: '120363000000000004@g.us', subject: 'Design Sprint Crew' },
  coffee: { id: 34, raw: '120363000000000005@g.us', subject: 'Coffee & Bakeries ☕' },
  family: { id: 35, raw: '120363000000000006@g.us', subject: 'Family Sunday Dinner 🍝' },
  boardgames: { id: 36, raw: '120363000000000007@g.us', subject: 'Board Game Night 🎲' },
  cycling: { id: 37, raw: '120363000000000008@g.us', subject: 'Cycling Crew 🚴' },
  photowalk: { id: 38, raw: '120363000000000009@g.us', subject: 'Photo Walkers 📷' },
  lisbon: { id: 39, raw: '120363000000000010@g.us', subject: 'Lisbon Trip 2024 🇵🇹' },
  tokyo: { id: 40, raw: '120363000000000011@g.us', subject: 'Tokyo Planning 2025 🇯🇵' },
  alumni: { id: 41, raw: '120363000000000012@g.us', subject: 'Old Office Alumni' },
};

// Load compact JPEG thumbnails (~2-5 KB each)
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
  vidHike: mediaInfo('Media/WhatsApp Video/VID-20261115-WA0001.mp4', { width: 640, height: 480, mime_type: 'video/mp4', thumbKey: 'hike' }),
  vidLisbon: mediaInfo('Media/WhatsApp Video/VID-20260714-WA0002.mp4', { width: 640, height: 426, mime_type: 'video/mp4', thumbKey: 'lisbon' }),
  gifCoffee: mediaInfo('Media/WhatsApp Animated Gifs/VID-20261122-WA0001.mp4', { width: 400, height: 300, mime_type: 'video/mp4', thumbKey: 'coffee' }),
  gifDog: mediaInfo('Media/WhatsApp Animated Gifs/VID-20261005-WA0002.mp4', { width: 320, height: 400, mime_type: 'video/mp4', thumbKey: 'dog' }),
  pttCafe: mediaInfo('Media/WhatsApp Voice Notes/PTT-20261127-WA0001.ogg', { mime_type: 'audio/ogg; codecs=opus' }),
  pttHike: mediaInfo('Media/WhatsApp Voice Notes/PTT-20261110-WA0002.ogg', { mime_type: 'audio/ogg; codecs=opus' }),
  pttMom: mediaInfo('Media/WhatsApp Voice Notes/PTT-20260918-WA0003.ogg', { mime_type: 'audio/ogg; codecs=opus' }),
  stkCoffee: mediaInfo('Media/WhatsApp Stickers/STK-20261125-WA0001.webp', { width: 512, height: 512, mime_type: 'image/webp' }),
  stkCat: mediaInfo('Media/WhatsApp Stickers/STK-20261118-WA0002.webp', { width: 512, height: 512, mime_type: 'image/webp' }),
  docLisbon: mediaInfo('Media/WhatsApp Documents/Lisbon_Itinerary_2024.pdf', { mime_type: 'application/pdf', media_name: 'Lisbon_Itinerary_2024.pdf' }),
  docPacking: mediaInfo('Media/WhatsApp Documents/Trail_Packing_List.csv', { mime_type: 'text/csv', media_name: 'Trail_Packing_List.csv' }),
  docBooks: mediaInfo('Media/WhatsApp Documents/Book_Club_Reading_List.txt', { mime_type: 'text/plain', media_name: 'Book_Club_Reading_List.txt' }),
};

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

// ---------------------------------------------------------------------------
// Rich Multi-Turn Conversation Templates
// Each step: { who: 'me' | 'other' | 0..N, text, quote?: offsetBack, type?, media?, thumb?, starred?, gapSec? }
// ---------------------------------------------------------------------------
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
    { who: 'other', text: 'Sending you that Sunday playlist I was talking about: https://example.com/playlists/sunday-morning', thumb: 'coffee' },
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
    { who: 'me', text: 'Found a tiny used bookstore two blocks from the station: https://example.com/places/cedar-books', thumb: 'books' },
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
    { who: 'me', text: 'Wait did you see this recipe for crispy roasted chickpeas? https://example.com/recipes/crispy-chickpeas', thumb: 'food' },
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
    { who: 1, text: 'Just spotted a new 12km loop near Cedar Creek: https://example.com/trails/cedar-creek', thumb: 'hike' },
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
  [
    { who: 1, text: 'Anyone have spare trekking poles I could borrow for Sunday?' },
    { who: 0, text: 'I have an extra collapsible pair in my closet!' },
    { who: 1, text: 'You are the best, thank you!', quote: 1 },
    { who: 'me', text: 'Bring a light windbreaker too, forecast says gusty at the summit.' },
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
    { who: 1, text: 'Package for Apartment 4B was left by the mailboxes.' },
    { who: 0, text: 'Ooh that is probably the new kettle!' },
    { who: 'me', text: 'Grabbing it on my way upstairs right now.', quote: 2 },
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
    { who: 1, text: 'Found a great interview with the author: https://example.com/books/author-interview', thumb: 'books' },
    { who: 0, text: 'Bookmarking this for after I finish the last two chapters!' },
    { who: 'me', text: 'The part about how she outlined the ending is wild.', quote: 2 },
    { who: 2, text: 'Okay now I definitely need to finish it tonight.' },
  ],
  [
    { who: 2, text: 'Who is hosting next week? My table can fit 6 easily.' },
    { who: 0, text: 'I vote your place! I will bring snacks.' },
    { who: 'me', text: 'Works for me — 7pm sharp?', quote: 2 },
    { who: 1, text: '7pm works! Might be 10 mins late depending on the train.' },
    { who: 2, text: 'No rush at all, we will start with snacks anyway.' },
  ],
  [
    { who: 0, text: 'Just scored a pristine secondhand copy of The Left Hand of Darkness!' },
    { who: 'me', text: 'Classic!! Top 5 sci-fi novel of all time.' },
    { who: 1, text: 'Nominating that for next quarter’s reading list.', quote: 2 },
    { who: 2, text: 'Seconded!' },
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
    { who: 0, text: 'Works for me — sharing the clickable prototype link beforehand: https://example.com/proto/export', thumb: 'coffee' },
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
  [
    { who: 0, text: 'Did everyone make it home okay in that rain?' },
    { who: 'me', text: 'Just walked through the door, totally dry!' },
    { who: 1, text: 'Home safe too, thanks for dinner Mom!', quote: 2 },
    { who: 0, text: '🥰' },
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

function buildDatabase() {
  fs.mkdirSync(FILES_DIR, { recursive: true });
  for (const ext of ['', '-wal', '-shm']) {
    const p = DB_PATH + ext;
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = DELETE');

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

  const insertJid = db.prepare('INSERT INTO jid (_id, user, raw_string) VALUES (?, ?, ?)');
  const insertJidMap = db.prepare('INSERT INTO jid_map (lid_row_id, jid_row_id) VALUES (?, ?)');

  for (const person of Object.values(PEOPLE)) {
    insertJid.run(person.id, person.phone, `${person.phone}@s.whatsapp.net`);
    if (person.lidId) {
      insertJid.run(person.lidId, `lid_${person.id}`, `lid_${person.id}@lid`);
      insertJidMap.run(person.lidId, person.id);
    }
  }
  for (const grp of Object.values(GROUPS)) {
    insertJid.run(grp.id, grp.raw.split('@')[0], grp.raw);
  }

  // 23 chats with realistic power-law activity levels
  const CHATS = [
    { id: 1, jid: PEOPLE.maya.lidId, subject: null, archived: 0, created: ts(2022, 1, 10, 9, 0), kind: 'direct', other: PEOPLE.maya.lidId, sessions: 165, endDate: ts(2026, 11, 29, 11, 0) },
    { id: 2, jid: GROUPS.hikers.id, subject: GROUPS.hikers.subject, archived: 0, created: ts(2022, 3, 5, 11, 0), kind: 'group', pool: GROUP_THREADS_OUTDOORS, members: [PEOPLE.maya, PEOPLE.samir, PEOPLE.clara, PEOPLE.theo, PEOPLE.lucas], sessions: 120, endDate: ts(2026, 11, 28, 19, 0) },
    { id: 3, jid: GROUPS.apt4b.id, subject: GROUPS.apt4b.subject, archived: 0, created: ts(2022, 6, 1, 14, 0), kind: 'group', pool: GROUP_THREADS_HOME, members: [PEOPLE.clara, PEOPLE.david, PEOPLE.sofia], sessions: 85, endDate: ts(2026, 11, 27, 20, 0) },
    { id: 4, jid: GROUPS.bookclub.id, subject: GROUPS.bookclub.subject, archived: 0, created: ts(2022, 9, 10, 18, 0), kind: 'group', pool: GROUP_THREADS_HOBBY, members: [PEOPLE.hannah, PEOPLE.maya, PEOPLE.clara, PEOPLE.samir, PEOPLE.priya], sessions: 70, endDate: ts(2026, 11, 26, 21, 0) },
    { id: 5, jid: PEOPLE.mom.id, subject: null, archived: 0, created: ts(2022, 1, 2, 10, 0), kind: 'direct', other: PEOPLE.mom.id, sessions: 65, endDate: ts(2026, 11, 25, 19, 0) },
    { id: 6, jid: PEOPLE.samir.lidId, subject: null, archived: 0, created: ts(2022, 2, 18, 12, 0), kind: 'direct', other: PEOPLE.samir.lidId, sessions: 58, endDate: ts(2026, 11, 26, 16, 0) },
    { id: 7, jid: GROUPS.sprint.id, subject: GROUPS.sprint.subject, archived: 0, created: ts(2023, 4, 3, 9, 30), kind: 'group', pool: GROUP_THREADS_WORK, members: [PEOPLE.hannah, PEOPLE.david, PEOPLE.theo, PEOPLE.priya], sessions: 54, endDate: ts(2026, 11, 23, 17, 0) },
    { id: 8, jid: GROUPS.coffee.id, subject: GROUPS.coffee.subject, archived: 0, created: ts(2023, 1, 15, 10, 0), kind: 'group', pool: GROUP_THREADS_HOBBY, members: [PEOPLE.maya, PEOPLE.elena, PEOPLE.sofia, PEOPLE.samir], sessions: 46, endDate: ts(2026, 11, 24, 14, 0) },
    { id: 9, jid: GROUPS.family.id, subject: GROUPS.family.subject, archived: 0, created: ts(2022, 2, 1, 17, 0), kind: 'group', pool: GROUP_THREADS_FAMILY, members: [PEOPLE.mom, PEOPLE.dad, PEOPLE.sofia], sessions: 44, endDate: ts(2026, 11, 22, 18, 0) },
    { id: 10, jid: PEOPLE.clara.id, subject: null, archived: 0, created: ts(2022, 5, 12, 11, 0), kind: 'direct', other: PEOPLE.clara.id, sessions: 38, endDate: ts(2026, 11, 21, 15, 0) },
    { id: 11, jid: GROUPS.boardgames.id, subject: GROUPS.boardgames.subject, archived: 0, created: ts(2023, 7, 8, 19, 0), kind: 'group', pool: GROUP_THREADS_HOBBY, members: [PEOPLE.david, PEOPLE.marcus, PEOPLE.noah, PEOPLE.elena], sessions: 34, endDate: ts(2026, 11, 19, 22, 0) },
    { id: 12, jid: PEOPLE.theo.id, subject: null, archived: 0, created: ts(2022, 8, 19, 13, 0), kind: 'direct', other: PEOPLE.theo.id, sessions: 30, endDate: ts(2026, 11, 17, 11, 0) },
    { id: 13, jid: GROUPS.cycling.id, subject: GROUPS.cycling.subject, archived: 0, created: ts(2023, 5, 1, 8, 0), kind: 'group', pool: GROUP_THREADS_OUTDOORS, members: [PEOPLE.lucas, PEOPLE.marcus, PEOPLE.samir], sessions: 28, endDate: ts(2026, 11, 14, 10, 0) },
    { id: 14, jid: PEOPLE.hannah.id, subject: null, archived: 0, created: ts(2023, 2, 4, 15, 0), kind: 'direct', other: PEOPLE.hannah.id, sessions: 24, endDate: ts(2026, 11, 12, 16, 0) },
    { id: 15, jid: GROUPS.photowalk.id, subject: GROUPS.photowalk.subject, archived: 0, created: ts(2023, 10, 12, 9, 0), kind: 'group', pool: GROUP_THREADS_OUTDOORS, members: [PEOPLE.elena, PEOPLE.noah, PEOPLE.maya, PEOPLE.priya], sessions: 22, endDate: ts(2026, 11, 8, 17, 0) },
    { id: 16, jid: PEOPLE.david.id, subject: null, archived: 0, created: ts(2022, 11, 3, 16, 0), kind: 'direct', other: PEOPLE.david.id, sessions: 20, endDate: ts(2026, 11, 4, 13, 0) },
    { id: 17, jid: PEOPLE.elena.id, subject: null, archived: 0, created: ts(2023, 6, 20, 12, 0), kind: 'direct', other: PEOPLE.elena.id, sessions: 16, endDate: ts(2026, 10, 28, 18, 0) },
    { id: 18, jid: PEOPLE.marcus.id, subject: null, archived: 0, created: ts(2024, 1, 9, 14, 0), kind: 'direct', other: PEOPLE.marcus.id, sessions: 14, endDate: ts(2026, 10, 15, 19, 0) },
    { id: 19, jid: PEOPLE.bikeshop.id, subject: null, archived: 0, created: ts(2025, 4, 10, 9, 0), kind: 'custom', sessions: 0, endDate: ts(2026, 9, 12, 15, 0) },
    { id: 20, jid: GROUPS.lisbon.id, subject: GROUPS.lisbon.subject, archived: 1, created: ts(2024, 5, 15, 19, 0), kind: 'group', pool: GROUP_THREADS_OUTDOORS, members: [PEOPLE.maya, PEOPLE.clara, PEOPLE.samir], sessions: 20, endDate: ts(2024, 10, 12, 14, 0) },
    { id: 21, jid: GROUPS.tokyo.id, subject: GROUPS.tokyo.subject, archived: 1, created: ts(2025, 1, 12, 18, 0), kind: 'group', pool: GROUP_THREADS_HOBBY, members: [PEOPLE.maya, PEOPLE.theo, PEOPLE.elena, PEOPLE.noah], sessions: 16, endDate: ts(2025, 6, 20, 20, 0) },
    { id: 22, jid: GROUPS.alumni.id, subject: GROUPS.alumni.subject, archived: 1, created: ts(2022, 4, 1, 12, 0), kind: 'group', pool: GROUP_THREADS_WORK, members: [PEOPLE.marcus, PEOPLE.priya, PEOPLE.lucas], sessions: 12, endDate: ts(2024, 12, 18, 17, 0) },
    { id: 23, jid: PEOPLE.courier.id, subject: null, archived: 1, created: ts(2025, 11, 4, 8, 15), kind: 'custom', sessions: 0, endDate: ts(2025, 11, 4, 13, 48) },
  ];

  const allEvents = [];
  let keyCounter = 20000;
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
      quoteRef: ev.quoteRef ?? null,
      action_type: ev.actionType ?? null,
    };
    allEvents.push(record);
    return record;
  }

  // System encryption banners & realistic group lifecycle events
  for (const chat of CHATS) {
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
  addEvent({ chat: 2, fromMe: true, sender: PEOPLE.clara.id, status: STATUS.CONTROL, actionType: ACTION_TYPE.CHANGE_STATUS, text: 'Weekend Hikers 🏔️', timestamp: ts(2024, 5, 2, 18, 20) });
  addEvent({ chat: 3, fromMe: true, sender: PEOPLE.david.id, status: STATUS.CONTROL, actionType: ACTION_TYPE.CODE_CHANGED, timestamp: ts(2025, 2, 14, 15, 10) });
  addEvent({ chat: 1, fromMe: true, sender: PEOPLE.maya.lidId, status: STATUS.CONTROL, actionType: ACTION_TYPE.CODE_CHANGED, timestamp: ts(2025, 8, 3, 11, 22) });

  // Helper to emit a multi-turn session into a chat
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
      const ev = addEvent({
        chat: chat.id,
        fromMe,
        sender,
        text: step.text,
        quoteRef,
        thumbnail: step.thumb ? THUMBS[step.thumb] : null,
        starred: step.starred || false,
        timestamp: curTs,
      });
      emitted.push(ev);
      curTs += (step.gapSec ?? randInt(35, 360)) * 1000;
    }

    // Natural organic media/feature injection calibrated to real-world ratios
    const r = rand();
    const lastEv = emitted[emitted.length - 1];
    const reactFromMe = !lastEv.from_me;
    const reactSender = reactFromMe ? null : chat.kind === 'direct' ? chat.other : pick(chat.members).id;

    if (r < 0.16) {
      // Photo + occasional quoted reply to the photo!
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
        starred: rand() < 0.06,
        timestamp: curTs + randInt(40, 240) * 1000,
      });
      if (rand() < 0.55) {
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
      // Looping GIF
      const gif = rand() < 0.55 ? MEDIA.gifCoffee : MEDIA.gifDog;
      addEvent({
        chat: chat.id,
        fromMe: reactFromMe,
        sender: reactSender,
        type: TYPE.GIF,
        media: gif,
        timestamp: curTs + randInt(25, 120) * 1000,
      });
    } else if (r < 0.225) {
      // Transparent Sticker
      const stk = rand() < 0.5 ? MEDIA.stkCoffee : MEDIA.stkCat;
      addEvent({
        chat: chat.id,
        fromMe: reactFromMe,
        sender: reactSender,
        type: TYPE.STICKER,
        media: stk,
        timestamp: curTs + randInt(20, 90) * 1000,
      });
    } else if (r < 0.245) {
      // Voice Note
      const ptt = pick([MEDIA.pttCafe, MEDIA.pttHike, MEDIA.pttMom]);
      const pttEv = addEvent({
        chat: chat.id,
        fromMe: reactFromMe,
        sender: reactSender,
        type: TYPE.AUDIO,
        media: ptt,
        timestamp: curTs + randInt(30, 150) * 1000,
      });
      if (rand() < 0.45) {
        const replyFromMe = !reactFromMe;
        const replySender = replyFromMe ? null : chat.kind === 'direct' ? chat.other : pick(chat.members).id;
        addEvent({
          chat: chat.id,
          fromMe: replyFromMe,
          sender: replySender,
          text: pick(['Sounds good, just listened!', 'Haha totally agree with you', 'Got it, see you then!']),
          quoteRef: pttEv,
          timestamp: pttEv.timestamp + randInt(40, 180) * 1000,
        });
      }
    } else if (r < 0.26) {
      // Short playable Video
      const vid = rand() < 0.6 ? MEDIA.vidHike : MEDIA.vidLisbon;
      addEvent({
        chat: chat.id,
        fromMe: reactFromMe,
        sender: reactSender,
        type: TYPE.VIDEO,
        media: vid,
        text: pick(['Quick clip from today!', 'Look at this view 🎥', 'Short panoramic clip before sunset']),
        caption: pick(['Quick clip from today!', 'Look at this view 🎥', 'Short panoramic clip before sunset']),
        timestamp: curTs + randInt(45, 200) * 1000,
      });
    } else if (r < 0.272) {
      // Deleted message
      addEvent({
        chat: chat.id,
        fromMe: reactFromMe,
        sender: reactSender,
        type: TYPE.DELETED,
        text: null,
        timestamp: curTs + randInt(20, 90) * 1000,
      });
    } else if (r < 0.285 && chat.kind === 'group') {
      // Group @mention
      const target = pick(chat.members);
      addEvent({
        chat: chat.id,
        fromMe: reactFromMe,
        sender: reactSender,
        text: `Hey @${target.phone} what do you think?`,
        timestamp: curTs + randInt(30, 140) * 1000,
      });
    } else if (r < 0.31) {
      // Single-emoji jumbo reaction
      addEvent({
        chat: chat.id,
        fromMe: reactFromMe,
        sender: reactSender,
        text: pick(SINGLE_EMOJIS),
        timestamp: curTs + randInt(15, 60) * 1000,
      });
    }
  }

  // Generate sessions across all chats proportional to their activity level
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

  // Ensure 365/365 calendar days are covered for "On This Day" across 2022–2026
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

  // -------------------------------------------------------------------------
  // Hand-Crafted Flagship Story Arcs & Showcase Moments (Main Screen & Views)
  // -------------------------------------------------------------------------
  // CHAT 1: MAYA LIN (Cross-history 2-year quote jump + hero coffee & hike photos + sticker + GIF + voice + link)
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
    quoteRef: mayaOldPromise, // Click to jump 2+ years back in history!
    timestamp: ts(2026, 11, 20, 17, 47),
  });
  addEvent({ chat: 1, fromMe: false, sender: PEOPLE.maya.lidId, text: '🎉', timestamp: ts(2026, 11, 20, 17, 48) });
  addEvent({ chat: 1, fromMe: true, type: TYPE.GIF, media: MEDIA.gifCoffee, text: 'My brain every Sunday morning', caption: 'My brain every Sunday morning', timestamp: ts(2026, 11, 22, 9, 15) });
  addEvent({ chat: 1, fromMe: false, sender: PEOPLE.maya.lidId, type: TYPE.STICKER, media: MEDIA.stkCoffee, timestamp: ts(2026, 11, 25, 8, 52) });
  addEvent({
    chat: 1,
    fromMe: false,
    sender: PEOPLE.maya.lidId,
    text: 'Found the roastery we were talking about — they open at 8am on Saturdays: https://example.com/sunlit-roastery',
    thumbnail: THUMBS.coffee,
    starred: true,
    timestamp: ts(2026, 11, 26, 18, 30),
  });
  addEvent({ chat: 1, fromMe: false, sender: PEOPLE.maya.lidId, type: TYPE.AUDIO, media: MEDIA.pttCafe, timestamp: ts(2026, 11, 27, 9, 40) });
  addEvent({ chat: 1, fromMe: true, text: 'On my way! Grabbing my camera too.', timestamp: ts(2026, 11, 27, 9, 42) });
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

  // CHAT 2: WEEKEND HIKERS (Documents, @mentions, video + reply, voice note, sticker)
  addEvent({ chat: 2, fromMe: true, type: TYPE.FILE, media: MEDIA.docPacking, text: 'Trail_Packing_List.csv', starred: true, timestamp: ts(2026, 11, 12, 20, 5) });
  addEvent({ chat: 2, fromMe: false, sender: PEOPLE.maya.lidId, text: `Hey @${PEOPLE.samir.phone} and @${PEOPLE.clara.phone} — updated the carpool pickup to 8:15am sharp!`, timestamp: ts(2026, 11, 13, 18, 30) });
  const hikeVid = addEvent({ chat: 2, fromMe: false, sender: PEOPLE.samir.lidId, type: TYPE.VIDEO, media: MEDIA.vidHike, text: 'Quick pan from the summit lookout! 🏔️', caption: 'Quick pan from the summit lookout! 🏔️', starred: true, timestamp: ts(2026, 11, 15, 16, 10) });
  addEvent({ chat: 2, fromMe: false, sender: PEOPLE.clara.id, text: 'So glad we caught that golden light!', quoteRef: hikeVid, timestamp: ts(2026, 11, 15, 16, 18) });
  addEvent({ chat: 2, fromMe: false, sender: PEOPLE.theo.id, type: TYPE.STICKER, media: MEDIA.stkCat, timestamp: ts(2026, 11, 18, 12, 4) });
  addEvent({ chat: 2, fromMe: true, text: `Who’s in for one more autumn trail before December? Pinging @${PEOPLE.maya.phone} @${PEOPLE.theo.phone}`, timestamp: ts(2026, 11, 28, 19, 40) });

  // CHAT 3: APARTMENT 4B (Starred apartment info, dog photo, deleted message)
  addEvent({ chat: 3, fromMe: false, sender: PEOPLE.clara.id, text: 'Saving this here so we never lose it:\nBuilding Wi-Fi: Apt4B_Fiber\nTrash pickup: Tuesday & Friday mornings\nSuper’s office hours: Mon–Fri 9–5', starred: true, timestamp: ts(2022, 6, 2, 16, 0) });
  addEvent({ chat: 3, fromMe: false, sender: PEOPLE.david.id, type: TYPE.DELETED, text: null, timestamp: ts(2026, 11, 21, 11, 12) });
  addEvent({ chat: 3, fromMe: false, sender: PEOPLE.david.id, text: 'Oops wrong chat! Anyway, utilities came out to $42 each this month.', timestamp: ts(2026, 11, 21, 11, 13) });
  addEvent({ chat: 3, fromMe: true, text: 'Just sent my share over. Thanks for handling it David!', timestamp: ts(2026, 11, 27, 20, 15) });

  // CHAT 4: BOOK CLUB (TXT document, link with thumbnail)
  addEvent({ chat: 4, fromMe: true, type: TYPE.FILE, media: MEDIA.docBooks, text: 'Book_Club_Reading_List.txt', starred: true, timestamp: ts(2026, 9, 4, 19, 10) });
  addEvent({ chat: 4, fromMe: false, sender: PEOPLE.maya.lidId, text: 'Discussion prompts for Sea of Tranquility: https://example.com/bookclub/sea-of-tranquility', thumbnail: THUMBS.books, starred: true, timestamp: ts(2026, 11, 24, 18, 5) });
  addEvent({ chat: 4, fromMe: false, sender: PEOPLE.clara.id, text: 'Can’t wait for Wednesday! Bringing spiced apple cider.', timestamp: ts(2026, 11, 26, 21, 12) });

  // CHAT 5: MOM (Starred recipe, birthday voice note)
  addEvent({ chat: 5, fromMe: false, sender: PEOPLE.mom.id, text: 'Quick tomato sauce recipe:\n- 2 tbsp olive oil & 3 garlic cloves\n- 1 can San Marzano tomatoes\n- Pinch of salt, fresh basil, simmer 25 mins\n- Finish with a spoonful of pasta water!', starred: true, timestamp: ts(2025, 3, 21, 12, 35) });
  addEvent({ chat: 5, fromMe: false, sender: PEOPLE.mom.id, type: TYPE.AUDIO, media: MEDIA.pttMom, timestamp: ts(2026, 9, 18, 9, 5) });
  addEvent({ chat: 5, fromMe: true, text: '❤️', timestamp: ts(2026, 9, 18, 9, 12) });
  addEvent({ chat: 5, fromMe: true, text: 'Love you Mom! Calling you this Sunday afternoon.', timestamp: ts(2026, 11, 25, 19, 45) });

  // CHAT 20: LISBON TRIP 2024 (Archived with PDF itinerary & video)
  addEvent({ chat: 20, fromMe: true, type: TYPE.FILE, media: MEDIA.docLisbon, text: 'Lisbon_Itinerary_2024.pdf', starred: true, timestamp: ts(2024, 9, 28, 18, 0) });
  addEvent({ chat: 20, fromMe: false, sender: PEOPLE.maya.lidId, text: 'Flight confirmation saved! Landing in Lisbon at 12:40 local time ✈️', starred: true, timestamp: ts(2024, 10, 3, 21, 15) });
  addEvent({ chat: 20, fromMe: true, type: TYPE.VIDEO, media: MEDIA.vidLisbon, text: 'Still can’t believe how peaceful Sintra was before the crowds arrived.', caption: 'Still can’t believe how peaceful Sintra was before the crowds arrived.', timestamp: ts(2024, 10, 6, 19, 20) });
  addEvent({ chat: 20, fromMe: false, sender: PEOPLE.samir.lidId, text: 'Best weekend trip ever. Archiving this chat until Lisbon Round 2!', timestamp: ts(2024, 10, 12, 14, 10) });

  // CHAT 19: UNSAVED BIKE SHOP (+1 555 019 4417)
  const bikeMsgs = [
    [true, 'Hi! Do you have availability this week for a basic spring tune-up on a gravel bike?', ts(2025, 4, 10, 9, 15)],
    [false, 'Hi there! Yes, we can take it in Thursday morning and have it ready by 5pm.', ts(2025, 4, 10, 9, 32)],
    [true, 'Awesome, I will drop it off around 9am Thursday!', ts(2025, 4, 10, 9, 35)],
    [false, 'All set — brakes adjusted, chain replaced, and wheels trued. Ready for pickup whenever you like!', ts(2025, 4, 12, 15, 40)],
    [true, 'Thank you! Rides like brand new 🚴', ts(2025, 4, 12, 18, 10)],
    [true, 'Hey again! Are you open this Saturday for a quick brake bleed?', ts(2026, 9, 10, 11, 20)],
    [false, 'Yep, open 10am–5pm Saturday. Drop by before noon if you can!', ts(2026, 9, 10, 11, 45)],
    [true, 'Perfect, see you Saturday morning!', ts(2026, 9, 12, 15, 0)],
  ];
  for (const [fromMe, text, t] of bikeMsgs) {
    addEvent({ chat: 19, fromMe, sender: fromMe ? null : PEOPLE.bikeshop.id, text, timestamp: t });
  }

  // CHAT 23: UNSAVED COURIER (+1 555 019 8842, archived)
  const courierMsgs = [
    [false, 'Hi! This is Alex from Maple Leaf Delivery. We have your bookshelf scheduled for delivery today between 1 and 3pm.', ts(2025, 11, 4, 8, 20)],
    [true, 'Thanks for the heads up! Please ring buzzer #402 when you arrive.', ts(2025, 11, 4, 8, 25)],
    [false, 'Will do, see you shortly.', ts(2025, 11, 4, 13, 12)],
    [false, 'Delivered to the lobby as requested. Have a great afternoon!', ts(2025, 11, 4, 13, 44)],
    [true, 'Got it, thank you so much!', ts(2025, 11, 4, 13, 48)],
  ];
  for (const [fromMe, text, t] of courierMsgs) {
    addEvent({ chat: 23, fromMe, sender: fromMe ? null : PEOPLE.courier.id, text, timestamp: t });
  }

  // Sort globally by timestamp so _id order strictly follows chronological order
  allEvents.sort((a, b) => a.timestamp - b.timestamp);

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
  const insertThumb = db.prepare('INSERT INTO message_thumbnail (message_row_id, thumbnail) VALUES (?, ?)');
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
  const insertSystem = db.prepare('INSERT INTO message_system (message_row_id, action_type) VALUES (?, ?)');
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
          const qThumb = q.media.thumbKey ? THUMBS[q.media.thumbKey] ?? null : null;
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
