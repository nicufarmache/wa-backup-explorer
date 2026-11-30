import { db } from '../models/db.js';

export const MESSAGE_SELECT = `
  message._id,
  message.chat_row_id,
  message.from_me,
  message.key_id,
  message.sender_jid_row_id,
  message.status,
  message.broadcast,
  message.recipient_count,
  message.participant_hash,
  message.origination_flags,
  message.origin,
  message.timestamp,
  message.received_timestamp,
  message.receipt_server_timestamp,
  message.message_type,
  message.text_data,
  message.starred,
  message.lookup_tables,
  message.sort_id,
  message.message_add_on_flags,

  message_media.file_path,
  message_media.width,
  message_media.height,
  message_media.media_name,
  message_media.mime_type,
  message_media.file_size,
  message_media.media_caption,

  message_thumbnail.thumbnail AS thumbnail,

  message_quoted.from_me AS quoted_from_me,
  message_quoted.timestamp AS quoted_timestamp,
  message_quoted.message_type AS quoted_message_type,
  message_quoted.text_data AS quoted_text_data,
  message_quoted.key_id AS quoted_key_id,

  message_quoted_media.file_path AS quoted_file_path,
  message_quoted_media.width AS quoted_width,
  message_quoted_media.height AS quoted_height,
  message_quoted_media.thumbnail AS quoted_thumbnail,

  jid_quoted.user AS quoted_user,
  jid2_quoted.user AS quoted_user2,

  message_system.action_type,

  jid.user,
  jid2.user AS user2
`;

export const MESSAGE_FROM = `
  message
  LEFT JOIN message_media ON message_media.message_row_id = message._id
  LEFT JOIN message_thumbnail ON message_thumbnail.message_row_id = message._id
  LEFT JOIN jid ON jid._id = message.sender_jid_row_id
  LEFT JOIN jid_map ON jid_map.lid_row_id = message.sender_jid_row_id
  LEFT JOIN jid AS jid2 ON jid2._id = jid_map.jid_row_id
  LEFT JOIN message_system ON message_system.message_row_id = message._id
  LEFT JOIN message_quoted ON message_quoted.message_row_id = message._id
  LEFT JOIN message_quoted_media ON message_quoted_media.message_row_id = message._id
  LEFT JOIN jid AS jid_quoted ON jid_quoted._id = message_quoted.sender_jid_row_id
  LEFT JOIN jid_map AS jid_map_quoted ON jid_map_quoted.lid_row_id = message_quoted.sender_jid_row_id
  LEFT JOIN jid AS jid2_quoted ON jid2_quoted._id = jid_map_quoted.jid_row_id
`;

export const formatMessageRow = (line) => {
  const newLine = {};
  if (line.quoted_message_type !== null && line.quoted_message_type !== undefined) {
    newLine.quoted = {};
  }
  Object.keys(line).forEach((prop) => {
    if (prop.startsWith('quoted_')) {
      if (newLine.quoted) {
        const newProp = prop.replace('quoted_', '');
        newLine.quoted[newProp] = line[prop];
      }
    } else {
      newLine[prop] = line[prop];
    }
  });

  if (newLine.quoted?.thumbnail && Buffer.isBuffer(newLine.quoted.thumbnail)) {
    newLine.quoted.thumbnail = newLine.quoted.thumbnail.toString('base64');
  }

  if (newLine.thumbnail && Buffer.isBuffer(newLine.thumbnail)) {
    newLine.thumbnail = newLine.thumbnail.toString('base64');
  }

  if (newLine.user2) {
    newLine.user = newLine.user2;
  }
  delete newLine.user2;

  if (newLine.quoted?.user2) {
    newLine.quoted.user = newLine.quoted.user2;
  }
  if (newLine.quoted) {
    delete newLine.quoted.user2;
  }

  return newLine;
};

// Legacy endpoint kept for backwards compatibility
export const messagesPage = (req, res) => {
  const chatId = Number(req.params.id);
  const start = Math.max(0, Number(req.params.start) || 0);
  const count = Math.min(500, Math.max(1, Number(req.params.count) || 100));

  const stmt = db.prepare(`
    SELECT ${MESSAGE_SELECT}
    FROM ${MESSAGE_FROM}
    WHERE message.chat_row_id = ?
    ORDER BY message._id DESC
    LIMIT ?, ?
  `);

  const data = stmt.all(chatId, start, count);
  res.status(200).json({ messages: data.map(formatMessageRow) });
};

// Modern bidirectional cursor-based pagination & time-travel jump endpoint
export const chatMessagesPage = (req, res) => {
  const chatId = Number(req.params.id);
  if (!Number.isFinite(chatId)) {
    return res.status(400).json({ error: 'Invalid chat id' });
  }

  const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 80));
  const before = req.query.before ? Number(req.query.before) : null;
  const after = req.query.after ? Number(req.query.after) : null;
  let around = req.query.around ? Number(req.query.around) : null;
  const aroundKeyId = typeof req.query.aroundKeyId === 'string' ? req.query.aroundKeyId : null;
  const aroundTimestamp = req.query.aroundTimestamp ? Number(req.query.aroundTimestamp) : null;
  const fromFirst = req.query.first === 'true' || req.query.first === '1';

  // Resolve key_id or timestamp to a target message _id
  if (!around && aroundKeyId) {
    const found = db
      .prepare('SELECT _id FROM message WHERE chat_row_id = ? AND key_id = ? LIMIT 1')
      .get(chatId, aroundKeyId);
    if (found) around = found._id;
  }

  if (!around && aroundTimestamp && Number.isFinite(aroundTimestamp)) {
    const found = db
      .prepare(
        'SELECT _id FROM message WHERE chat_row_id = ? AND timestamp >= ? ORDER BY _id ASC LIMIT 1',
      )
      .get(chatId, aroundTimestamp);
    if (found) {
      around = found._id;
    } else {
      const last = db
        .prepare('SELECT _id FROM message WHERE chat_row_id = ? ORDER BY _id DESC LIMIT 1')
        .get(chatId);
      if (last) around = last._id;
    }
  }

  let rows = [];
  let hasOlder = false;
  let hasNewer = false;
  let targetId = null;

  if (around && Number.isFinite(around)) {
    targetId = around;
    const half = Math.floor(limit / 2);

    const olderRows = db
      .prepare(`
        SELECT ${MESSAGE_SELECT}
        FROM ${MESSAGE_FROM}
        WHERE message.chat_row_id = ? AND message._id <= ?
        ORDER BY message._id DESC
        LIMIT ?
      `)
      .all(chatId, around, half + 1);

    hasOlder = olderRows.length > half;
    const olderSlice = olderRows.slice(0, half).reverse();

    const newerRows = db
      .prepare(`
        SELECT ${MESSAGE_SELECT}
        FROM ${MESSAGE_FROM}
        WHERE message.chat_row_id = ? AND message._id > ?
        ORDER BY message._id ASC
        LIMIT ?
      `)
      .all(chatId, around, half + 1);

    hasNewer = newerRows.length > half;
    const newerSlice = newerRows.slice(0, half);

    rows = [...olderSlice, ...newerSlice];
  } else if (before && Number.isFinite(before)) {
    const olderRows = db
      .prepare(`
        SELECT ${MESSAGE_SELECT}
        FROM ${MESSAGE_FROM}
        WHERE message.chat_row_id = ? AND message._id < ?
        ORDER BY message._id DESC
        LIMIT ?
      `)
      .all(chatId, before, limit + 1);

    hasOlder = olderRows.length > limit;
    hasNewer = true;
    rows = olderRows.slice(0, limit).reverse();
  } else if (after && Number.isFinite(after)) {
    const newerRows = db
      .prepare(`
        SELECT ${MESSAGE_SELECT}
        FROM ${MESSAGE_FROM}
        WHERE message.chat_row_id = ? AND message._id > ?
        ORDER BY message._id ASC
        LIMIT ?
      `)
      .all(chatId, after, limit + 1);

    hasNewer = newerRows.length > limit;
    hasOlder = true;
    rows = newerRows.slice(0, limit);
  } else if (fromFirst) {
    const firstRows = db
      .prepare(`
        SELECT ${MESSAGE_SELECT}
        FROM ${MESSAGE_FROM}
        WHERE message.chat_row_id = ?
        ORDER BY message._id ASC
        LIMIT ?
      `)
      .all(chatId, limit + 1);

    hasOlder = false;
    hasNewer = firstRows.length > limit;
    rows = firstRows.slice(0, limit);
    if (rows.length > 0) targetId = rows[0]._id;
  } else {
    // Latest messages
    const latestRows = db
      .prepare(`
        SELECT ${MESSAGE_SELECT}
        FROM ${MESSAGE_FROM}
        WHERE message.chat_row_id = ?
        ORDER BY message._id DESC
        LIMIT ?
      `)
      .all(chatId, limit + 1);

    hasOlder = latestRows.length > limit;
    hasNewer = false;
    rows = latestRows.slice(0, limit).reverse();
  }

  return res.status(200).json({
    messages: rows.map(formatMessageRow),
    hasOlder,
    hasNewer,
    targetId,
  });
};
