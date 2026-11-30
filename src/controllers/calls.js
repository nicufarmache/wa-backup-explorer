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

const safeQueryGet = (sql, params = []) => {
  try {
    return db.prepare(sql).get(...params);
  } catch {
    return null;
  }
};

// GET /v1/calls — global call history
export const callsPage = (req, res) => {
  contacts.onReady(() => {
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 60));
    const filter = typeof req.query.filter === 'string' ? req.query.filter.toLowerCase() : 'all';

    const where = ['1=1'];
    const params = [];

    if (filter === 'video') {
      where.push('cl.video_call = 1');
    } else if (filter === 'voice') {
      where.push('cl.video_call = 0');
    } else if (filter === 'missed') {
      where.push('cl.from_me = 0 AND cl.call_result IN (2, 4, 6)');
    } else if (filter === 'group') {
      where.push('cl.group_jid_row_id IS NOT NULL AND cl.group_jid_row_id > 0');
    }

    const rows = safeQueryAll(
      `SELECT
         cl._id,
         cl.jid_row_id,
         cl.from_me,
         cl.timestamp,
         cl.video_call,
         cl.duration,
         cl.call_result,
         cl.group_jid_row_id,
         COALESCE(j2.user, j.user) AS peer_user,
         c._id AS chat_id,
         c.subject AS chat_subject,
         gc._id AS group_chat_id,
         gc.subject AS group_subject
       FROM call_log cl
       LEFT JOIN jid j ON j._id = cl.jid_row_id
       LEFT JOIN jid_map jm ON jm.lid_row_id = cl.jid_row_id
       LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
       LEFT JOIN chat c ON c.jid_row_id = cl.jid_row_id
       LEFT JOIN chat gc ON gc.jid_row_id = cl.group_jid_row_id
       WHERE ${where.join(' AND ')}
       ORDER BY cl.timestamp DESC
       LIMIT ?, ?`,
      [...params, offset, limit + 1],
    );

    const hasMore = rows.length > limit;
    const slice = rows.slice(0, limit);

    // Fetch group call participants for this page
    const callIds = slice.map((r) => r._id);
    const participantsByCall = new Map();
    if (callIds.length > 0) {
      const pRows = safeQueryAll(
        `SELECT
           clp.call_log_row_id,
           clp.jid_row_id,
           clp.call_result,
           COALESCE(j2.user, j.user) AS user
         FROM call_log_participant_v2 clp
         LEFT JOIN jid j ON j._id = clp.jid_row_id
         LEFT JOIN jid_map jm ON jm.lid_row_id = clp.jid_row_id
         LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
         WHERE clp.call_log_row_id IN (${callIds.map(() => '?').join(',')})`,
        callIds,
      );
      for (const p of pRows) {
        if (!participantsByCall.has(p.call_log_row_id)) {
          participantsByCall.set(p.call_log_row_id, []);
        }
        const name = getDisplayName({ jidRowId: p.jid_row_id, user: p.user }) || 'Unknown';
        participantsByCall.get(p.call_log_row_id).push({ name, call_result: p.call_result });
      }
    }

    const summary = safeQueryGet(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN video_call = 1 THEN 1 ELSE 0 END) AS video,
        SUM(CASE WHEN from_me = 0 AND call_result IN (2, 4, 6) THEN 1 ELSE 0 END) AS missed,
        SUM(duration) AS total_duration
      FROM call_log
    `) || { total: 0, video: 0, missed: 0, total_duration: 0 };

    const calls = slice.map((r) => {
      const isGroup = Boolean(r.group_jid_row_id && r.group_jid_row_id > 0);
      const name = isGroup
        ? r.group_subject || 'Group call'
        : r.chat_subject ||
          getDisplayName({ jidRowId: r.jid_row_id, user: r.peer_user }) ||
          'Unknown';
      return {
        _id: r._id,
        chat_id: isGroup ? r.group_chat_id : r.chat_id,
        name,
        is_group: isGroup,
        from_me: r.from_me === 1,
        timestamp: r.timestamp,
        video_call: r.video_call === 1,
        duration: r.duration || 0,
        call_result: r.call_result,
        participants: participantsByCall.get(r._id) || [],
      };
    });

    res.status(200).json({ calls, hasMore, summary });
  });
};
