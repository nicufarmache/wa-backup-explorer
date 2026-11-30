import { db } from '../models/db.js';
import { contacts } from '../models/contacts.js';
import { getDisplayName } from '../models/displayNames.js';

let chatCountsCache = null;

const safeQueryAll = (sql, params = []) => {
  try {
    return db.prepare(sql).all(...params);
  } catch {
    return [];
  }
};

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

  const communityChatIds = new Set(
    safeQueryAll('SELECT chat_row_id FROM community_chat').map((r) => r.chat_row_id),
  );

  // Map labels to jid_row_id
  const labelsByJid = new Map();
  for (const r of safeQueryAll(`
    SELECT lj.jid_row_id, l._id AS label_id, l.label_name, l.color_id
    FROM labeled_jid lj
    JOIN labels l ON l._id = lj.label_id
  `)) {
    if (!labelsByJid.has(r.jid_row_id)) labelsByJid.set(r.jid_row_id, []);
    labelsByJid.get(r.jid_row_id).push({
      id: r.label_id,
      name: r.label_name,
      color_id: r.color_id,
    });
  }

  const data = db
    .prepare(`
      SELECT
        chat_view._id,
        chat_view.jid_row_id,
        jid.raw_string AS user,
        jid.server AS server,
        jid2.user AS user2,
        chat_view.subject,
        chat_view.sort_timestamp,
        chat_view.created_timestamp,
        chat_view.archived,
        chat_view.hidden,
        chat_view.group_type,
        chat_view.ephemeral_expiration,
        chat_view.group_member_count,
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
    const bareUser = line.user2 ?? line.user?.split('@')?.[0] ?? null;

    if (newLine.subject === null) {
      const id = contacts.match(bareUser);
      if (id !== null) {
        newLine.contact = {
          id,
          name: contacts.list[id].name,
        };
      } else {
        const displayName = getDisplayName({ jidRowId: line.jid_row_id, user: bareUser });
        if (displayName && displayName !== `+${bareUser}`) {
          newLine.display_name = displayName;
        }
      }
    }

    if (newLine.user2) {
      newLine.user = newLine.user2;
    }
    delete newLine.user2;

    // Classify chat kind
    let chatKind = 'direct';
    if (line.server === 'newsletter') {
      chatKind = 'channel';
    } else if (line.server === 'broadcast') {
      chatKind = 'broadcast';
    } else if (line.server === 'bot') {
      chatKind = 'bot';
    } else if (communityChatIds.has(line._id) || line.group_type === 1 || line.group_type === 3) {
      chatKind = 'community';
    } else if (line.subject !== null || line.server === 'g.us') {
      chatKind = 'group';
    }
    newLine.chat_kind = chatKind;
    newLine.labels = labelsByJid.get(line.jid_row_id) || [];

    const stats = countsMap.get(newLine._id);
    newLine.message_count = stats?.message_count ?? 0;
    newLine.first_timestamp = stats?.first_timestamp ?? newLine.created_timestamp;

    return newLine;
  });
};

export const chatsPage = (req, res) => {
  contacts.onReady(() => {
    const dataWithContacts = getChatsWithNames();
    const labels = safeQueryAll('SELECT _id AS id, label_name AS name, color_id, type, hidden FROM labels WHERE hidden = 0 ORDER BY sort_id ASC');
    res.status(200).json({ chats: dataWithContacts, labels });
  });
};

// GET /v1/chats/:id/info — group participants, past members, pinned messages, ephemeral settings
export const chatInfoPage = (req, res) => {
  contacts.onReady(() => {
    const chatId = Number(req.params.id);
    if (!Number.isFinite(chatId)) {
      return res.status(400).json({ error: 'Invalid chat id' });
    }

    const chatRow = db
      .prepare(`
        SELECT
          cv._id,
          cv.jid_row_id,
          cv.subject,
          cv.created_timestamp,
          cv.ephemeral_expiration,
          cv.group_type,
          cv.group_member_count,
          cv.archived,
          cv.hidden,
          j.raw_string,
          j.server
        FROM chat_view cv
        LEFT JOIN jid j ON j._id = cv.jid_row_id
        WHERE cv._id = ?
      `)
      .get(chatId);

    if (!chatRow) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    // Active group participants
    const participants = safeQueryAll(
      `SELECT
         gpu.user_jid_row_id,
         gpu.rank,
         gpu.add_timestamp,
         gpu.join_method,
         gpu.label,
         COALESCE(j2.user, j.user) AS user
       FROM group_participant_user gpu
       LEFT JOIN jid j ON j._id = gpu.user_jid_row_id
       LEFT JOIN jid_map jm ON jm.lid_row_id = gpu.user_jid_row_id
       LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
       WHERE gpu.group_jid_row_id = ?
       ORDER BY gpu.rank DESC, gpu.add_timestamp ASC`,
      [chatRow.jid_row_id],
    ).map((p) => ({
      jid_row_id: p.user_jid_row_id,
      user: p.user,
      name: getDisplayName({ jidRowId: p.user_jid_row_id, user: p.user }) || 'Unknown',
      role: p.rank === 2 ? 'creator' : p.rank === 1 ? 'admin' : 'member',
      add_timestamp: p.add_timestamp || null,
      label: p.label || null,
    }));

    // Past participants
    const pastParticipants = safeQueryAll(
      `SELECT
         gpp.user_jid_row_id,
         gpp.timestamp,
         gpp.reason,
         COALESCE(j2.user, j.user) AS user
       FROM group_past_participant_user gpp
       LEFT JOIN jid j ON j._id = gpp.user_jid_row_id
       LEFT JOIN jid_map jm ON jm.lid_row_id = gpp.user_jid_row_id
       LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
       WHERE gpp.group_jid_row_id = ?
       ORDER BY gpp.timestamp DESC`,
      [chatRow.jid_row_id],
    ).map((p) => ({
      user: p.user,
      name: getDisplayName({ jidRowId: p.user_jid_row_id, user: p.user }) || 'Unknown',
      timestamp: p.timestamp || null,
      reason: p.reason,
    }));

    // Pinned messages in chat
    const pinnedMessages = safeQueryAll(
      `SELECT
         m._id,
         m.timestamp,
         m.message_type,
         m.text_data,
         m.from_me,
         m.sender_jid_row_id,
         COALESCE(j2.user, j.user) AS user,
         map.sender_timestamp AS pinned_timestamp
       FROM message_add_on mao
       JOIN message_add_on_pin_in_chat map ON map.message_add_on_row_id = mao._id
       JOIN message m ON m._id = mao.parent_message_row_id
       LEFT JOIN jid j ON j._id = m.sender_jid_row_id
       LEFT JOIN jid_map jm ON jm.lid_row_id = m.sender_jid_row_id
       LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
       WHERE mao.chat_row_id = ? AND map.pin_in_chat_state = 1
       ORDER BY map.sender_timestamp DESC
       LIMIT 10`,
      [chatId],
    ).map((m) => ({
      _id: m._id,
      timestamp: m.timestamp,
      message_type: m.message_type,
      text_data: m.text_data,
      sender_name:
        m.from_me === 1
          ? 'Me'
          : getDisplayName({ jidRowId: m.sender_jid_row_id, user: m.user }) || 'Unknown',
      pinned_timestamp: m.pinned_timestamp,
    }));

    return res.status(200).json({
      chat: {
        _id: chatRow._id,
        subject: chatRow.subject,
        created_timestamp: chatRow.created_timestamp,
        ephemeral_expiration: chatRow.ephemeral_expiration || 0,
        group_type: chatRow.group_type || 0,
        group_member_count: chatRow.group_member_count || participants.length,
        server: chatRow.server,
        raw_string: chatRow.raw_string,
      },
      participants,
      pastParticipants,
      pinnedMessages,
    });
  });
};
