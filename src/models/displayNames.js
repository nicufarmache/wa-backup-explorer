import { db } from './db.js';
import { contacts } from './contacts.js';

let loaded = false;
const lidDisplayByJidId = new Map();
const lidDisplayByUser = new Map();
const jidCache = new Map();

const ensureLoaded = () => {
  if (loaded) return;
  loaded = true;
  try {
    const rows = db
      .prepare(`
        SELECT
          ldn.lid_row_id,
          ldn.display_name,
          ldn.username,
          j_lid.user AS lid_user,
          j_real.user AS real_user,
          j_real._id AS real_jid_id
        FROM lid_display_name ldn
        LEFT JOIN jid j_lid ON j_lid._id = ldn.lid_row_id
        LEFT JOIN jid_map jm ON jm.lid_row_id = ldn.lid_row_id
        LEFT JOIN jid j_real ON j_real._id = jm.jid_row_id
      `)
      .all();

    for (const r of rows) {
      const label = r.display_name || (r.username ? `@${r.username}` : null);
      if (!label) continue;
      if (r.lid_row_id) lidDisplayByJidId.set(r.lid_row_id, label);
      if (r.real_jid_id) lidDisplayByJidId.set(r.real_jid_id, label);
      if (r.lid_user) lidDisplayByUser.set(r.lid_user, label);
      if (r.real_user) lidDisplayByUser.set(r.real_user, label);
    }
  } catch {
    // Older WhatsApp DBs may not have lid_display_name
  }
};

export const getJidInfo = (jidRowId) => {
  if (!jidRowId) return null;
  if (jidCache.has(jidRowId)) return jidCache.get(jidRowId);
  try {
    const row = db
      .prepare(`
        SELECT
          j._id,
          j.user,
          j.server,
          j.raw_string,
          j2.user AS mapped_user
        FROM jid j
        LEFT JOIN jid_map jm ON jm.lid_row_id = j._id
        LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
        WHERE j._id = ?
      `)
      .get(jidRowId);
    const info = row
      ? {
          id: row._id,
          user: row.mapped_user || row.user || null,
          raw_user: row.user || null,
          server: row.server || null,
          raw_string: row.raw_string || null,
        }
      : null;
    jidCache.set(jidRowId, info);
    return info;
  } catch {
    return null;
  }
};

export const getDisplayName = ({ jidRowId = null, user = null } = {}) => {
  ensureLoaded();
  if (user) {
    const contactIdx = contacts.match(user);
    if (contactIdx !== null) return contacts.list[contactIdx].name;
    if (lidDisplayByUser.has(user)) return lidDisplayByUser.get(user);
  }
  if (jidRowId) {
    if (lidDisplayByJidId.has(jidRowId)) return lidDisplayByJidId.get(jidRowId);
    const info = getJidInfo(jidRowId);
    if (info?.user) {
      const contactIdx = contacts.match(info.user);
      if (contactIdx !== null) return contacts.list[contactIdx].name;
      if (lidDisplayByUser.has(info.user)) return lidDisplayByUser.get(info.user);
      return `+${info.user}`;
    }
  }
  return user ? `+${user}` : null;
};

export const getLidDisplayNameMap = () => {
  ensureLoaded();
  return lidDisplayByUser;
};
