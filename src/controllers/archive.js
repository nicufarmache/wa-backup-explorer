import { db } from '../models/db.js';
import { contacts } from '../models/contacts.js';
import { getDisplayName } from '../models/displayNames.js';
import { getChatsWithNames } from './chats.js';

const TYPE_MAP = {
  text: [0],
  image: [1],
  audio: [2],
  video: [3],
  video_note: [81],
  file: [9],
  gif: [13],
  sticker: [20],
  poll: [66],
  location: [5, 16],
  contact: [4, 14],
  event: [92],
  call: [8, 10, 90],
  visual: [1, 3, 13, 81],
};

let hasFtsTable = null;
const checkFtsAvailable = () => {
  if (hasFtsTable !== null) return hasFtsTable;
  try {
    const row = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='message_ftsv2'")
      .get();
    hasFtsTable = Boolean(row);
  } catch {
    hasFtsTable = false;
  }
  return hasFtsTable;
};

const buildFtsQuery = (raw) => {
  const tokens = raw
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/["*^():]/g, '').trim())
    .filter((t) => t.length > 0);
  if (tokens.length === 0) return null;
  return tokens.map((t) => `"${t}"*`).join(' ');
};

const buildChatNameMap = () => {
  const chats = getChatsWithNames();
  const map = new Map();
  for (const chat of chats) {
    const isChat = chat.subject !== null;
    let name = '+' + (chat.user?.split('@')[0] ?? '');
    if (isChat && chat.subject) {
      name = chat.subject;
    } else if (chat.contact) {
      name = chat.contact.name;
    } else if (chat.display_name) {
      name = chat.display_name;
    }
    map.set(chat._id, { name, isChat });
  }
  return map;
};

const resolveSenderName = (user, fromMe) => {
  if (fromMe === 1) return 'Me';
  if (!user) return 'Unknown';
  return getDisplayName({ user }) || `+${user}`;
};

// GET /v1/chats/:id/timeline — monthly activity counts & active calendar days
export const chatTimelinePage = (req, res) => {
  const chatId = Number(req.params.id);
  if (!Number.isFinite(chatId)) {
    return res.status(400).json({ error: 'Invalid chat id' });
  }

  const months = db
    .prepare(`
      SELECT
        strftime('%Y-%m', timestamp / 1000, 'unixepoch', 'localtime') AS month,
        COUNT(*) AS count,
        MIN(timestamp) AS first_timestamp,
        MAX(timestamp) AS last_timestamp
      FROM message
      WHERE chat_row_id = ? AND timestamp > 0
      GROUP BY month
      ORDER BY month DESC
    `)
    .all(chatId);

  const days = db
    .prepare(`
      SELECT DISTINCT
        strftime('%Y-%m-%d', timestamp / 1000, 'unixepoch', 'localtime') AS day
      FROM message
      WHERE chat_row_id = ? AND timestamp > 0
      ORDER BY day DESC
    `)
    .all(chatId)
    .map((r) => r.day);

  const summary = db
    .prepare(`
      SELECT
        COUNT(*) AS total_messages,
        MIN(timestamp) AS first_timestamp,
        MAX(timestamp) AS last_timestamp
      FROM message
      WHERE chat_row_id = ? AND timestamp > 0
    `)
    .get(chatId);

  return res.status(200).json({
    months,
    days,
    totalMessages: summary?.total_messages ?? 0,
    firstTimestamp: summary?.first_timestamp ?? null,
    lastTimestamp: summary?.last_timestamp ?? null,
  });
};

// GET /v1/search — global or in-chat search with filters
export const searchPage = (req, res) => {
  contacts.onReady(() => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const chatId = req.query.chatId ? Number(req.query.chatId) : null;
    const type = typeof req.query.type === 'string' ? req.query.type.toLowerCase() : '';
    const fromMe = req.query.fromMe === '1' || req.query.fromMe === '0' ? Number(req.query.fromMe) : null;
    const starred = req.query.starred === '1' || req.query.starred === 'true';
    const fromDate = typeof req.query.fromDate === 'string' && req.query.fromDate ? req.query.fromDate : null;
    const toDate = typeof req.query.toDate === 'string' && req.query.toDate ? req.query.toDate : null;
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

    const where = ['message.timestamp > 0'];
    const params = [];

    if (chatId !== null && Number.isFinite(chatId)) {
      where.push('message.chat_row_id = ?');
      params.push(chatId);
    }

    const ftsQuery = q && checkFtsAvailable() ? buildFtsQuery(q) : null;
    let useFts = Boolean(ftsQuery);

    if (useFts) {
      where.push('message_ftsv2.content MATCH ?');
      params.push(ftsQuery);
    } else if (q) {
      where.push('(message.text_data LIKE ? OR message_media.media_caption LIKE ? OR message_media.media_name LIKE ?)');
      const pattern = `%${q}%`;
      params.push(pattern, pattern, pattern);
    }

    if (type === 'link') {
      where.push("(message.text_data LIKE '%http://%' OR message.text_data LIKE '%https://%')");
    } else if (type && TYPE_MAP[type]) {
      const types = TYPE_MAP[type];
      where.push(`message.message_type IN (${types.map(() => '?').join(',')})`);
      params.push(...types);
    }

    if (fromMe !== null) {
      where.push('message.from_me = ?');
      params.push(fromMe);
    }

    if (starred) {
      where.push('message.starred = 1');
    }

    if (fromDate) {
      const ts = Date.parse(`${fromDate}T00:00:00`);
      if (Number.isFinite(ts)) {
        where.push('message.timestamp >= ?');
        params.push(ts);
      }
    }

    if (toDate) {
      const ts = Date.parse(`${toDate}T23:59:59.999`);
      if (Number.isFinite(ts)) {
        where.push('message.timestamp <= ?');
        params.push(ts);
      }
    }

    const fromClause = useFts
      ? `message_ftsv2
         JOIN message ON message._id = message_ftsv2.docid`
      : 'message';

    const buildSql = (fromSql, whereSql) => `
        SELECT
          message._id,
          message.chat_row_id,
          message.from_me,
          message.key_id,
          message.timestamp,
          message.message_type,
          message.text_data,
          message.starred,
          message_media.file_path,
          message_media.media_name,
          jid.user,
          jid2.user AS user2
        FROM ${fromSql}
        LEFT JOIN message_media ON message_media.message_row_id = message._id
        LEFT JOIN jid ON jid._id = message.sender_jid_row_id
        LEFT JOIN jid_map ON jid_map.lid_row_id = message.sender_jid_row_id
        LEFT JOIN jid AS jid2 ON jid2._id = jid_map.jid_row_id
        WHERE ${whereSql}
        ORDER BY message._id DESC
        LIMIT ?, ?
      `;

    let rows;
    try {
      rows = db.prepare(buildSql(fromClause, where.join(' AND '))).all(...params, offset, limit + 1);
    } catch {
      // Fallback to LIKE search if FTS query syntax fails
      const fallbackWhere = where.filter((w) => !w.includes('message_ftsv2'));
      const fallbackParams = [...params];
      if (useFts) {
        const idx = where.findIndex((w) => w.includes('message_ftsv2'));
        if (idx !== -1) fallbackParams.splice(idx - 1, 1);
        fallbackWhere.push('(message.text_data LIKE ? OR message_media.media_caption LIKE ? OR message_media.media_name LIKE ?)');
        const pattern = `%${q}%`;
        fallbackParams.push(pattern, pattern, pattern);
      }
      rows = db.prepare(buildSql('message', fallbackWhere.join(' AND '))).all(...fallbackParams, offset, limit + 1);
    }

    const hasMore = rows.length > limit;
    const chatMap = buildChatNameMap();

    const results = rows.slice(0, limit).map((row) => {
      const user = row.user2 || row.user || null;
      const chatInfo = chatMap.get(row.chat_row_id) ?? { name: `Chat #${row.chat_row_id}`, isChat: false };
      return {
        _id: row._id,
        chat_row_id: row.chat_row_id,
        chat_name: chatInfo.name,
        is_chat: chatInfo.isChat,
        from_me: row.from_me,
        sender_name: resolveSenderName(user, row.from_me),
        key_id: row.key_id,
        timestamp: row.timestamp,
        message_type: row.message_type,
        text_data: row.text_data,
        starred: row.starred,
        file_path: row.file_path,
        media_name: row.media_name,
      };
    });

    res.status(200).json({ results, hasMore });
  });
};

// GET /v1/media — chat or global media, files, and links gallery
export const mediaPage = (req, res) => {
  contacts.onReady(() => {
    const chatId = req.query.chatId ? Number(req.query.chatId) : null;
    const kind = typeof req.query.kind === 'string' ? req.query.kind.toLowerCase() : 'visual';
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const limit = Math.min(120, Math.max(1, Number(req.query.limit) || 60));

    const where = ['message.timestamp > 0'];
    const params = [];

    if (chatId !== null && Number.isFinite(chatId)) {
      where.push('message.chat_row_id = ?');
      params.push(chatId);
    }

    if (kind === 'link') {
      where.push("(message.text_data LIKE '%http://%' OR message.text_data LIKE '%https://%')");
    } else {
      const types = TYPE_MAP[kind] || TYPE_MAP.visual;
      where.push(`message.message_type IN (${types.map(() => '?').join(',')})`);
      params.push(...types);
      where.push("message_media.file_path IS NOT NULL AND message_media.file_path != ''");
    }

    const rows = db
      .prepare(`
        SELECT
          message._id,
          message.chat_row_id,
          message.from_me,
          message.timestamp,
          message.message_type,
          message.text_data,
          message.starred,
          message_media.file_path,
          message_media.width,
          message_media.height,
          message_media.media_name,
          message_media.mime_type,
          message_media.file_size,
          jid.user,
          jid2.user AS user2
        FROM message
        LEFT JOIN message_media ON message_media.message_row_id = message._id
        LEFT JOIN jid ON jid._id = message.sender_jid_row_id
        LEFT JOIN jid_map ON jid_map.lid_row_id = message.sender_jid_row_id
        LEFT JOIN jid AS jid2 ON jid2._id = jid_map.jid_row_id
        WHERE ${where.join(' AND ')}
        ORDER BY message._id DESC
        LIMIT ?, ?
      `)
      .all(...params, offset, limit + 1);

    const hasMore = rows.length > limit;
    const chatMap = buildChatNameMap();

    const items = rows.slice(0, limit).map((row) => {
      const user = row.user2 || row.user || null;
      const chatInfo = chatMap.get(row.chat_row_id) ?? { name: `Chat #${row.chat_row_id}`, isChat: false };
      return {
        _id: row._id,
        chat_row_id: row.chat_row_id,
        chat_name: chatInfo.name,
        from_me: row.from_me,
        sender_name: resolveSenderName(user, row.from_me),
        timestamp: row.timestamp,
        message_type: row.message_type,
        text_data: row.text_data,
        starred: row.starred,
        file_path: row.file_path,
        width: row.width,
        height: row.height,
        media_name: row.media_name,
        mime_type: row.mime_type,
        file_size: row.file_size,
      };
    });

    res.status(200).json({ items, hasMore });
  });
};

// GET /v1/starred — starred messages across all chats or a specific chat
export const starredPage = (req, res) => {
  contacts.onReady(() => {
    const chatId = req.query.chatId ? Number(req.query.chatId) : null;
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

    const where = ['message.starred = 1'];
    const params = [];

    if (chatId !== null && Number.isFinite(chatId)) {
      where.push('message.chat_row_id = ?');
      params.push(chatId);
    }

    const rows = db
      .prepare(`
        SELECT
          message._id,
          message.chat_row_id,
          message.from_me,
          message.key_id,
          message.timestamp,
          message.message_type,
          message.text_data,
          message.starred,
          message_media.file_path,
          jid.user,
          jid2.user AS user2
        FROM message
        LEFT JOIN message_media ON message_media.message_row_id = message._id
        LEFT JOIN jid ON jid._id = message.sender_jid_row_id
        LEFT JOIN jid_map ON jid_map.lid_row_id = message.sender_jid_row_id
        LEFT JOIN jid AS jid2 ON jid2._id = jid_map.jid_row_id
        WHERE ${where.join(' AND ')}
        ORDER BY message._id DESC
        LIMIT ?, ?
      `)
      .all(...params, offset, limit + 1);

    const hasMore = rows.length > limit;
    const chatMap = buildChatNameMap();

    const items = rows.slice(0, limit).map((row) => {
      const user = row.user2 || row.user || null;
      const chatInfo = chatMap.get(row.chat_row_id) ?? { name: `Chat #${row.chat_row_id}`, isChat: false };
      return {
        _id: row._id,
        chat_row_id: row.chat_row_id,
        chat_name: chatInfo.name,
        from_me: row.from_me,
        sender_name: resolveSenderName(user, row.from_me),
        key_id: row.key_id,
        timestamp: row.timestamp,
        message_type: row.message_type,
        text_data: row.text_data,
        starred: row.starred,
        file_path: row.file_path,
      };
    });

    res.status(200).json({ items, hasMore });
  });
};

// GET /v1/on-this-day — messages from previous years on today's month-day
export const onThisDayPage = (req, res) => {
  contacts.onReady(() => {
    const now = new Date();
    const month = String(Number(req.query.month) || now.getMonth() + 1).padStart(2, '0');
    const day = String(Number(req.query.day) || now.getDate()).padStart(2, '0');
    const mmdd = `${month}-${day}`;

    const rows = db
      .prepare(`
        SELECT
          message._id,
          message.chat_row_id,
          message.from_me,
          message.timestamp,
          message.message_type,
          message.text_data,
          message_media.file_path,
          jid.user,
          jid2.user AS user2
        FROM message
        LEFT JOIN message_media ON message_media.message_row_id = message._id
        LEFT JOIN jid ON jid._id = message.sender_jid_row_id
        LEFT JOIN jid_map ON jid_map.lid_row_id = message.sender_jid_row_id
        LEFT JOIN jid AS jid2 ON jid2._id = jid_map.jid_row_id
        WHERE message.timestamp > 0
          AND strftime('%m-%d', message.timestamp / 1000, 'unixepoch', 'localtime') = ?
          AND (message.text_data IS NOT NULL OR message_media.file_path IS NOT NULL)
          AND message.message_type IN (0, 1, 3, 13)
        ORDER BY message.timestamp DESC
        LIMIT 80
      `)
      .all(mmdd);

    const chatMap = buildChatNameMap();
    const items = rows.map((row) => {
      const user = row.user2 || row.user || null;
      const chatInfo = chatMap.get(row.chat_row_id) ?? { name: `Chat #${row.chat_row_id}`, isChat: false };
      return {
        _id: row._id,
        chat_row_id: row.chat_row_id,
        chat_name: chatInfo.name,
        from_me: row.from_me,
        sender_name: resolveSenderName(user, row.from_me),
        timestamp: row.timestamp,
        message_type: row.message_type,
        text_data: row.text_data,
        file_path: row.file_path,
      };
    });

    res.status(200).json({ date: mmdd, items });
  });
};

let globalStatsCache = null;

// GET /v1/stats — global or per-chat archive statistics
export const statsPage = (req, res) => {
  contacts.onReady(() => {
    const chatId = req.query.chatId ? Number(req.query.chatId) : null;
    const isScoped = chatId !== null && Number.isFinite(chatId);
    if (!isScoped && globalStatsCache) {
      return res.status(200).json(globalStatsCache);
    }
    const whereClause = isScoped ? 'WHERE chat_row_id = ? AND timestamp > 0' : 'WHERE timestamp > 0';
    const params = isScoped ? [chatId] : [];

    const overview = db
      .prepare(`
        SELECT
          COUNT(*) AS total_messages,
          SUM(CASE WHEN from_me = 1 THEN 1 ELSE 0 END) AS sent_messages,
          SUM(CASE WHEN starred = 1 THEN 1 ELSE 0 END) AS starred_messages,
          MIN(timestamp) AS first_timestamp,
          MAX(timestamp) AS last_timestamp
        FROM message
        ${whereClause}
      `)
      .get(...params);

    const byType = db
      .prepare(`
        SELECT message_type, COUNT(*) AS count
        FROM message
        ${whereClause}
        GROUP BY message_type
        ORDER BY count DESC
      `)
      .all(...params);

    const byYear = db
      .prepare(`
        SELECT
          strftime('%Y', timestamp / 1000, 'unixepoch', 'localtime') AS year,
          COUNT(*) AS count
        FROM message
        ${whereClause}
        GROUP BY year
        ORDER BY year ASC
      `)
      .all(...params);

    const chatMap = buildChatNameMap();
    let topChats = [];
    let topSenders = [];

    if (!isScoped) {
      const topRows = db
        .prepare(`
          SELECT chat_row_id, COUNT(*) AS count
          FROM message
          WHERE timestamp > 0
          GROUP BY chat_row_id
          ORDER BY count DESC
          LIMIT 15
        `)
        .all();

      topChats = topRows.map((r) => ({
        chat_row_id: r.chat_row_id,
        name: chatMap.get(r.chat_row_id)?.name ?? `Chat #${r.chat_row_id}`,
        count: r.count,
      }));
    } else {
      const senderRows = db
        .prepare(`
          SELECT
            message.from_me,
            COALESCE(jid2.user, jid.user) AS user,
            COUNT(*) AS count
          FROM message
          LEFT JOIN jid ON jid._id = message.sender_jid_row_id
          LEFT JOIN jid_map ON jid_map.lid_row_id = message.sender_jid_row_id
          LEFT JOIN jid AS jid2 ON jid2._id = jid_map.jid_row_id
          WHERE message.chat_row_id = ? AND message.timestamp > 0
          GROUP BY message.from_me, COALESCE(jid2.user, jid.user)
          ORDER BY count DESC
        `)
        .all(chatId);

      // Merge rows that resolve to the same display name (e.g. multiple JIDs/LIDs for "Me" or a contact)
      const mergedSenders = new Map();
      for (const r of senderRows) {
        const name = resolveSenderName(r.user, r.from_me);
        mergedSenders.set(name, (mergedSenders.get(name) ?? 0) + r.count);
      }
      topSenders = Array.from(mergedSenders.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 15);
    }

    const payload = {
      overview,
      byType,
      byYear,
      topChats,
      topSenders,
    };
    if (!isScoped) {
      globalStatsCache = payload;
    }
    res.status(200).json(payload);
  });
};

// GET /v1/chats/:id/export — export chat slice as markdown, json, or html
export const exportChatPage = (req, res) => {
  contacts.onReady(() => {
    const chatId = Number(req.params.id);
    if (!Number.isFinite(chatId)) {
      return res.status(400).json({ error: 'Invalid chat id' });
    }

    const format = typeof req.query.format === 'string' ? req.query.format.toLowerCase() : 'md';
    const fromDate = typeof req.query.fromDate === 'string' && req.query.fromDate ? req.query.fromDate : null;
    const toDate = typeof req.query.toDate === 'string' && req.query.toDate ? req.query.toDate : null;

    const where = ['message.chat_row_id = ?', 'message.timestamp > 0'];
    const params = [chatId];

    if (fromDate) {
      const ts = Date.parse(`${fromDate}T00:00:00`);
      if (Number.isFinite(ts)) {
        where.push('message.timestamp >= ?');
        params.push(ts);
      }
    }
    if (toDate) {
      const ts = Date.parse(`${toDate}T23:59:59.999`);
      if (Number.isFinite(ts)) {
        where.push('message.timestamp <= ?');
        params.push(ts);
      }
    }

    const rows = db
      .prepare(`
        SELECT
          message._id,
          message.from_me,
          message.timestamp,
          message.message_type,
          message.text_data,
          message.starred,
          message_media.file_path,
          jid.user,
          jid2.user AS user2
        FROM message
        LEFT JOIN message_media ON message_media.message_row_id = message._id
        LEFT JOIN jid ON jid._id = message.sender_jid_row_id
        LEFT JOIN jid_map ON jid_map.lid_row_id = message.sender_jid_row_id
        LEFT JOIN jid AS jid2 ON jid2._id = jid_map.jid_row_id
        WHERE ${where.join(' AND ')}
        ORDER BY message._id ASC
        LIMIT 50000
      `)
      .all(...params);

    const chatMap = buildChatNameMap();
    const chatName = chatMap.get(chatId)?.name ?? `chat-${chatId}`;
    const safeFileName = chatName.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 60) || `chat-${chatId}`;

    const items = rows.map((r) => ({
      id: r._id,
      timestamp: new Date(r.timestamp).toISOString(),
      sender: resolveSenderName(r.user2 || r.user || null, r.from_me),
      type: r.message_type,
      text: r.text_data ?? (r.file_path ? `[Media: ${r.file_path}]` : ''),
      file_path: r.file_path,
      starred: r.starred === 1,
    }));

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}.json"`);
      return res.send(JSON.stringify({ chat: chatName, exportedAt: new Date().toISOString(), messages: items }, null, 2));
    }

    if (format === 'html') {
      const escapeHtml = (s) =>
        String(s)
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;')
          .replaceAll('>', '&gt;')
          .replaceAll('"', '&quot;');

      const body = items
        .map(
          (m) =>
            `<div class="msg ${m.sender === 'Me' ? 'me' : ''}"><div class="meta"><b>${escapeHtml(m.sender)}</b> · ${escapeHtml(new Date(m.timestamp).toLocaleString())}</div><div class="text">${escapeHtml(m.text)}</div></div>`,
        )
        .join('\n');

      const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(chatName)}</title><style>body{font-family:system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;background:#efeae2;color:#111b21}h1{font-size:20px}.msg{background:#fff;padding:8px 12px;border-radius:8px;margin:6px 0;box-shadow:0 1px 1px rgba(0,0,0,.08)}.msg.me{background:#d9fdd3;margin-left:15%}.meta{font-size:11px;color:#54656f;margin-bottom:3px}.text{white-space:pre-wrap;word-break:break-word;font-size:14px}</style></head><body><h1>${escapeHtml(chatName)}</h1>${body}</body></html>`;

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}.html"`);
      return res.send(html);
    }

    // Default: Markdown
    const lines = [`# ${chatName}`, '', ...items.map((m) => `- **${m.sender}** (${new Date(m.timestamp).toLocaleString()}): ${m.text.replaceAll('\n', '  \n  ')}`)];
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}.md"`);
    return res.send(lines.join('\n'));
  });
};
