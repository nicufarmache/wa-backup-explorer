import type { ApiMessage, Contact, MessageData, MessageMention } from '../types';
import { match } from './contacts';

export const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const escapeHtml = (s: string): string =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

/**
 * Safely formats WhatsApp text markup (*bold*, _italic_, ~strike~, `code`, ```block```, > quote, URLs, search highlight)
 * into sanitized HTML. All user text is HTML-escaped before formatting tags are applied.
 */
export const formatWhatsAppText = (raw: string, highlightQuery = ''): string => {
  if (!raw) return '';

  // Extract fenced code blocks first so their contents aren't formatted
  const placeholders: string[] = [];
  const stash = (html: string) => {
    const idx = placeholders.length;
    placeholders.push(html);
    return `\u0000PH${idx}\u0000`;
  };

  let text = raw.replace(/```([\s\S]*?)```/g, (_m, code: string) =>
    stash(
      `<pre class="my-1 overflow-x-auto rounded bg-black/8 px-2 py-1 font-mono text-[12px] dark:bg-black/30">${escapeHtml(code.trim())}</pre>`,
    ),
  );

  // Inline code
  text = text.replace(/`([^`\n]+)`/g, (_m, code: string) =>
    stash(
      `<code class="rounded bg-black/8 px-1 py-0.5 font-mono text-[12.5px] dark:bg-black/30">${escapeHtml(code)}</code>`,
    ),
  );

  // URLs
  text = text.replace(/(https?:\/\/[^\s]+)/g, (url: string) => {
    const safeUrl = escapeHtml(url);
    return stash(
      `<a href="${safeUrl}" target="_blank" rel="noreferrer" class="text-[#027eb5] underline hover:opacity-80 dark:text-[#53bdeb]">${safeUrl}</a>`,
    );
  });

  // Escape remaining raw text
  text = escapeHtml(text);

  // Blockquotes (lines starting with "> ")
  text = text.replace(
    /(^|\n)&gt;\s?([^\n]+)/g,
    '$1<span class="my-0.5 block border-l-2 border-wa-accent/60 pl-2 text-black/75 dark:text-white/75">$2</span>',
  );

  // WhatsApp inline formatting: *bold*, _italic_, ~strikethrough~
  text = text.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<strong>$2</strong>');
  text = text.replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
  text = text.replace(/(^|[\s(])~([^~\n]+)~(?=[\s).,!?:;]|$)/g, '$1<del>$2</del>');

  // Search highlight
  const q = highlightQuery.trim();
  if (q) {
    const qRegex = new RegExp(`(${escapeRegExp(escapeHtml(q))})`, 'gi');
    text = text.replace(
      qRegex,
      '<mark class="rounded bg-yellow-300 px-0.5 text-black">$1</mark>',
    );
  }

  // Restore stashed HTML blocks
  text = text.replace(/\u0000PH(\d+)\u0000/g, (_m, i: string) => placeholders[Number(i)] ?? '');

  return text;
};

export const processMessages = (
  list: ApiMessage[],
  contacts: Contact[],
  reverse = false,
): MessageData[] => {
  const generateColor = (colorIndex: number | null): string =>
    colorIndex === null ? '#777777' : `hsl(${(colorIndex * 105) % 360}, 55%, 45%)`;

  const parseUser = (
    user: string | null,
    displayName?: string | null,
  ): [string | null, string] => {
    const id = match(user, contacts);
    const name =
      id !== null
        ? contacts[id].name
        : displayName
          ? displayName
          : user
            ? `+${user}`
            : null;
    const numericUser = user ? Number(user) : NaN;
    const color = generateColor(Number.isFinite(numericUser) ? numericUser % 10000 : null);
    return [name, color];
  };

  const replaceTags = (
    text: string | null,
    mentions?: MessageMention[],
  ): string | null => {
    if (!text) return text;
    let out = text;

    // First resolve structured mentions from DB (handles LIDs & display names)
    if (mentions && mentions.length > 0) {
      for (const m of mentions) {
        if (!m.display_name) continue;
        if (m.raw_user) {
          out = out.replaceAll(`@${m.raw_user}`, `@${m.display_name}`);
        }
        if (m.user && m.user !== m.raw_user) {
          out = out.replaceAll(`@${m.user}`, `@${m.display_name}`);
        }
      }
    }

    // Fallback numeric phone mention matching against contacts.csv
    const regex = /@(\d{7,})/g;
    return out.replaceAll(regex, (_matchedText, matchedNumber: string) => {
      const id = match(matchedNumber, contacts);
      const name = id !== null ? contacts[id].name : matchedNumber;
      return `@${name}`;
    });
  };

  let lastUser: string | null = null;
  let lastDate: string | null = null;

  const source = reverse ? [...list].reverse() : list;

  // Hide child items of albums that are already rendered in this same page
  const albumParentIdsInPage = new Set(
    source.filter((m) => m.message_type === 99 && m.album && m.album.items.length > 0).map((m) => m._id),
  );
  const filtered = source.filter(
    (m) => !(m.album_parent_id && albumParentIdsInPage.has(m.album_parent_id)),
  );

  return filtered.map((dbLine) => {
    const date = Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(dbLine.timestamp);
    const time = Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(dbLine.timestamp);
    const [name, color] = parseUser(dbLine.user, dbLine.display_name);
    const isStatus =
      (dbLine.from_me === 1 && dbLine.status === 6) ||
      (dbLine.message_type === 7 && dbLine.action_type !== null);
    const isSent = dbLine.from_me === 1 && !isStatus;
    const hasQuote = !!dbLine.quoted;
    const text_data = replaceTags(dbLine.text_data, dbLine.mentions);

    let quoted = dbLine.quoted;
    if (quoted) {
      const [quotedName, quotedColor] = parseUser(quoted.user, quoted.display_name);
      quoted = {
        ...quoted,
        name: quotedName,
        color: quotedColor,
        text_data: replaceTags(quoted.text_data, quoted.mentions),
      };
    }

    const isFirstOnDay = lastDate !== date;
    lastDate = date;

    let isFirstFromUser = false;
    if (!isStatus) {
      isFirstFromUser = lastUser !== dbLine.user || isFirstOnDay;
      lastUser = dbLine.user;
    }

    return {
      ...dbLine,
      date,
      time,
      name,
      color,
      isStatus,
      isSent,
      hasQuote,
      text_data,
      quoted,
      isFirstOnDay,
      isFirstFromUser,
    };
  });
};

export const formatShortDate = (timestamp: number): string => {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) {
    return Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(date);
  }
  const isSameYear = date.getFullYear() === now.getFullYear();
  if (isSameYear) {
    return Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
  }
  return Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(
    date,
  );
};

export const getInitials = (name: string): string => {
  const cleaned = name.replace(/[^\p{L}\p{N}\s]/gu, '').trim();
  if (!cleaned) return '#';
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
};

export const formatCount = (n: number): string => {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
};

export const formatDuration = (secs: number | null | undefined): string => {
  if (!secs || secs <= 0) return '0:00';
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
};
