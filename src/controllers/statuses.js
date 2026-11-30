import { db } from '../models/db.js';
import { contacts } from '../models/contacts.js';
import { getDisplayName } from '../models/displayNames.js';

const safeQueryAll = (sql, params = []) => {
  try {
    return db.prepare(sql).all(...params);
  } catch {
    return [];
  }
};

// GET /v1/statuses — WhatsApp Statuses (Stories)
export const statusesPage = (req, res) => {
  contacts.onReady(() => {
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 60));

    const rows = safeQueryAll(
      `SELECT
         m._id,
         m.chat_row_id,
         m.from_me,
         m.sender_jid_row_id,
         m.timestamp,
         m.message_type,
         m.text_data,
         mm.file_path,
         mm.mime_type,
         mm.media_caption,
         mm.width,
         mm.height,
         mt.background_color,
         mt.text_color,
         smi.has_embedded_music,
         smi.is_group_status,
         COALESCE(j2.user, j.user) AS user,
         c.subject AS chat_subject
       FROM status_message_info smi
       JOIN message m ON m._id = smi.message_row_id
       LEFT JOIN message_media mm ON mm.message_row_id = m._id
       LEFT JOIN message_text mt ON mt.message_row_id = m._id
       LEFT JOIN jid j ON j._id = m.sender_jid_row_id
       LEFT JOIN jid_map jm ON jm.lid_row_id = m.sender_jid_row_id
       LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
       LEFT JOIN chat c ON c._id = m.chat_row_id
       ORDER BY m.timestamp DESC
       LIMIT ?, ?`,
      [offset, limit + 1],
    );

    const hasMore = rows.length > limit;
    const statuses = rows.slice(0, limit).map((r) => ({
      _id: r._id,
      chat_row_id: r.chat_row_id,
      from_me: r.from_me === 1,
      sender_name:
        r.from_me === 1
          ? 'Me'
          : getDisplayName({ jidRowId: r.sender_jid_row_id, user: r.user }) ||
            r.chat_subject ||
            'Unknown',
      timestamp: r.timestamp,
      message_type: r.message_type,
      text_data: r.text_data || r.media_caption || null,
      file_path: r.file_path || null,
      mime_type: r.mime_type || null,
      width: r.width || null,
      height: r.height || null,
      background_color: r.background_color || null,
      has_embedded_music: r.has_embedded_music === 1,
      is_group_status: r.is_group_status === 1,
    }));

    res.status(200).json({ statuses, hasMore });
  });
};
