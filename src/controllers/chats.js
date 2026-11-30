import { db } from '../models/db.js';
import { contacts } from '../models/contacts.js';

let chatCountsCache = null;

export const getChatCountsMap = () => {
  if (chatCountsCache) return chatCountsCache;
  const rows = db
    .prepare(`
      SELECT
        chat_row_id,
        COUNT(*) AS message_count,
        MIN(timestamp) AS first_timestamp
      FROM message
      GROUP BY chat_row_id
    `)
    .all();

  const map = new Map();
  for (const row of rows) {
    map.set(row.chat_row_id, {
      message_count: row.message_count,
      first_timestamp: row.first_timestamp,
    });
  }
  chatCountsCache = map;
  return map;
};

export const getChatsWithNames = () => {
  const countsMap = getChatCountsMap();
  const data = db
    .prepare(`
      SELECT
        chat_view._id,
        jid.raw_string AS user,
        jid2.user AS user2,
        chat_view.subject,
        chat_view.sort_timestamp,
        chat_view.created_timestamp,
        chat_view.archived,
        last_msg.text_data AS last_message_text,
        last_msg.message_type AS last_message_type,
        last_msg.from_me AS last_message_from_me
      FROM chat_view
      LEFT JOIN jid ON jid._id = chat_view.jid_row_id
      LEFT JOIN jid_map ON jid_map.lid_row_id = chat_view.jid_row_id
      LEFT JOIN jid AS jid2 ON jid2._id = jid_map.jid_row_id
      LEFT JOIN message AS last_msg ON last_msg._id = chat_view.display_message_row_id
      ORDER BY chat_view.sort_timestamp DESC
    `)
    .all();

  return data.map((line) => {
    const newLine = { ...line };
    if (newLine.subject === null) {
      const id = contacts.match(line.user2 ?? line.user?.split('@')?.[0] ?? null);
      if (id !== null) {
        newLine.contact = {
          id,
          name: contacts.list[id].name,
        };
      }
    }

    if (newLine.user2) {
      newLine.user = newLine.user2;
    }
    delete newLine.user2;

    const stats = countsMap.get(newLine._id);
    newLine.message_count = stats?.message_count ?? 0;
    newLine.first_timestamp = stats?.first_timestamp ?? newLine.created_timestamp;

    return newLine;
  });
};

export const chatsPage = (req, res) => {
  contacts.onReady(() => {
    const dataWithContacts = getChatsWithNames();
    res.status(200).json({ chats: dataWithContacts });
  });
};
