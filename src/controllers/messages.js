import { db } from '../models/db.js';
import { getDisplayName } from '../models/displayNames.js';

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
  message_media.media_duration,
  message_media.page_count,
  message_media.is_animated_sticker,
  message_media.raw_transcription_text,
  message_media.first_viewed_timestamp,

  message_thumbnail.thumbnail AS thumbnail,

  message_quoted.from_me AS quoted_from_me,
  message_quoted.timestamp AS quoted_timestamp,
  message_quoted.message_type AS quoted_message_type,
  message_quoted.text_data AS quoted_text_data,
  message_quoted.key_id AS quoted_key_id,
  message_quoted.sender_jid_row_id AS quoted_sender_jid_row_id,

  message_quoted_media.file_path AS quoted_file_path,
  message_quoted_media.width AS quoted_width,
  message_quoted_media.height AS quoted_height,
  message_quoted_media.thumbnail AS quoted_thumbnail,
  message_quoted_media.media_name AS quoted_media_name,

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

const safeQueryAll = (sql, params = []) => {
  try {
    return db.prepare(sql).all(...params);
  } catch {
    return [];
  }
};

const parseVcard = (raw) => {
  if (!raw || typeof raw !== 'string') return { fn: 'Contact', phones: [], org: null, raw: raw || '' };
  const lines = raw.split(/\r?\n/);
  let fn = null;
  let org = null;
  const phones = [];
  for (const line of lines) {
    if (/^FN[:;]/i.test(line)) {
      fn = line.replace(/^FN[^:]*:/i, '').trim();
    } else if (/^ORG[:;]/i.test(line)) {
      org = line.replace(/^ORG[^:]*:/i, '').replace(/;+$/, '').trim();
    } else if (/^(item\d+\.)?TEL[:;]/i.test(line)) {
      const val = line.replace(/^(item\d+\.)?TEL[^:]*:/i, '').trim();
      if (val && !phones.includes(val)) phones.push(val);
    }
  }
  return { fn: fn || phones[0] || 'Contact', phones, org, raw };
};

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
    const qDisplay = getDisplayName({
      jidRowId: newLine.quoted.sender_jid_row_id,
      user: newLine.quoted.user,
    });
    if (qDisplay) newLine.quoted.display_name = qDisplay;
  }

  const displayName = getDisplayName({
    jidRowId: newLine.sender_jid_row_id,
    user: newLine.user,
  });
  if (displayName) {
    newLine.display_name = displayName;
  }

  return newLine;
};

export const hydrateMessages = (messages) => {
  if (!messages || messages.length === 0) return messages;

  const byId = new Map();
  const ids = [];
  const pollIds = [];
  const eventIds = [];
  const locationIds = [];
  const vcardIds = [];
  const callIds = [];
  const albumIds = [];
  const viewOnceIds = [];
  const audioIds = [];
  const templateIds = [];
  const systemIds = [];
  const revokedIds = [];
  const quotedIds = [];

  for (const m of messages) {
    byId.set(m._id, m);
    ids.push(m._id);
    const t = m.message_type;
    if (t === 66) pollIds.push(m._id);
    if (t === 92) eventIds.push(m._id);
    if (t === 5 || t === 16) locationIds.push(m._id);
    if (t === 4 || t === 14) vcardIds.push(m._id);
    if (t === 8 || t === 10 || t === 90) callIds.push(m._id);
    if (t === 99) albumIds.push(m._id);
    if (t === 42 || t === 43 || t === 82) viewOnceIds.push(m._id);
    if (t === 2) audioIds.push(m._id);
    if ([25, 27, 28, 45, 46, 49, 55, 57, 62].includes(t)) templateIds.push(m._id);
    if (m.action_type !== null && m.action_type !== undefined) systemIds.push(m._id);
    if (t === 15 || t === 64) revokedIds.push(m._id);
    if (m.quoted) quotedIds.push(m._id);
  }

  const ph = (arr) => arr.map(() => '?').join(',');

  // 1. Reactions
  const reactionRows = safeQueryAll(
    `SELECT
       mao.parent_message_row_id,
       mao.from_me,
       mao.sender_jid_row_id,
       mao.timestamp,
       mar.reaction,
       COALESCE(j2.user, j.user) AS sender_user
     FROM message_add_on mao
     JOIN message_add_on_reaction mar ON mar.message_add_on_row_id = mao._id
     LEFT JOIN jid j ON j._id = mao.sender_jid_row_id
     LEFT JOIN jid_map jm ON jm.lid_row_id = mao.sender_jid_row_id
     LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
     WHERE mao.parent_message_row_id IN (${ph(ids)})
       AND mar.reaction IS NOT NULL AND mar.reaction != ''
     ORDER BY mao.timestamp ASC`,
    ids,
  );
  for (const r of reactionRows) {
    const msg = byId.get(r.parent_message_row_id);
    if (!msg) continue;
    if (!msg.reactions) msg.reactions = [];
    msg.reactions.push({
      emoji: r.reaction,
      from_me: r.from_me === 1,
      sender_name:
        r.from_me === 1
          ? 'Me'
          : getDisplayName({ jidRowId: r.sender_jid_row_id, user: r.sender_user }) || 'Unknown',
      timestamp: r.timestamp,
    });
  }

  // 2. Edited info
  const editRows = safeQueryAll(
    `SELECT message_row_id, edited_timestamp FROM message_edit_info WHERE message_row_id IN (${ph(ids)})`,
    ids,
  );
  for (const r of editRows) {
    const msg = byId.get(r.message_row_id);
    if (msg) msg.edited = { edited_timestamp: r.edited_timestamp };
  }

  // 3. Pinned info
  const pinRows = safeQueryAll(
    `SELECT mao.parent_message_row_id, map.pin_in_chat_state, map.sender_timestamp
     FROM message_add_on mao
     JOIN message_add_on_pin_in_chat map ON map.message_add_on_row_id = mao._id
     WHERE mao.parent_message_row_id IN (${ph(ids)})
     ORDER BY map.sender_timestamp DESC`,
    ids,
  );
  for (const r of pinRows) {
    const msg = byId.get(r.parent_message_row_id);
    if (msg && !msg.pinned && r.pin_in_chat_state === 1) {
      msg.pinned = { state: r.pin_in_chat_state, timestamp: r.sender_timestamp };
    }
  }

  // 4. Link previews (message_text)
  const linkPreviewRows = safeQueryAll(
    `SELECT message_row_id, url, page_title, description, preview_type
     FROM message_text
     WHERE message_row_id IN (${ph(ids)})
       AND (page_title IS NOT NULL OR description IS NOT NULL OR url IS NOT NULL)`,
    ids,
  );
  for (const r of linkPreviewRows) {
    const msg = byId.get(r.message_row_id);
    if (msg && (r.page_title || r.description)) {
      msg.link_preview = {
        url: r.url,
        title: r.page_title,
        description: r.description,
        preview_type: r.preview_type,
      };
    }
  }

  // 5. Mentions
  const mentionRows = safeQueryAll(
    `SELECT
       mm.message_row_id,
       mm.jid_row_id,
       mm.display_name,
       j.user AS raw_user,
       COALESCE(j2.user, j.user) AS resolved_user
     FROM message_mentions mm
     LEFT JOIN jid j ON j._id = mm.jid_row_id
     LEFT JOIN jid_map jm ON jm.lid_row_id = mm.jid_row_id
     LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
     WHERE mm.message_row_id IN (${ph(ids)})`,
    ids,
  );
  for (const r of mentionRows) {
    const msg = byId.get(r.message_row_id);
    if (!msg) continue;
    if (!msg.mentions) msg.mentions = [];
    const name =
      r.display_name ||
      getDisplayName({ jidRowId: r.jid_row_id, user: r.resolved_user }) ||
      r.resolved_user ||
      r.raw_user;
    msg.mentions.push({
      raw_user: r.raw_user,
      user: r.resolved_user,
      display_name: name,
    });
  }

  // 6. Forwarded info
  const fwdRows = safeQueryAll(
    `SELECT message_row_id, forward_score FROM message_forwarded WHERE message_row_id IN (${ph(ids)})`,
    ids,
  );
  for (const r of fwdRows) {
    const msg = byId.get(r.message_row_id);
    if (msg) msg.forwarded = { score: r.forward_score || 1 };
  }

  // 7. Ephemeral info
  const ephRows = safeQueryAll(
    `SELECT message_row_id, duration, expire_timestamp, keep_in_chat
     FROM message_ephemeral WHERE message_row_id IN (${ph(ids)})`,
    ids,
  );
  for (const r of ephRows) {
    const msg = byId.get(r.message_row_id);
    if (msg) {
      msg.ephemeral = {
        duration: r.duration,
        expire_timestamp: r.expire_timestamp,
        keep_in_chat: r.keep_in_chat === 1,
      };
    }
  }

  // 8. Bot & Newsletter metadata
  const botRows = safeQueryAll(
    `SELECT message_row_id, model_type, message_disclaimer
     FROM bot_message_info WHERE message_row_id IN (${ph(ids)})`,
    ids,
  );
  for (const r of botRows) {
    const msg = byId.get(r.message_row_id);
    if (msg) msg.bot_info = { model_type: r.model_type, disclaimer: r.message_disclaimer };
  }

  const nlRows = safeQueryAll(
    `SELECT message_row_id, view_count, forwards_count, comments_count
     FROM newsletter_message WHERE message_row_id IN (${ph(ids)})`,
    ids,
  );
  for (const r of nlRows) {
    const msg = byId.get(r.message_row_id);
    if (msg) {
      msg.newsletter_info = {
        view_count: r.view_count,
        forwards_count: r.forwards_count,
        comments_count: r.comments_count,
      };
    }
  }

  // 9. Polls
  if (pollIds.length > 0) {
    const polls = safeQueryAll(
      `SELECT message_row_id, selectable_options_count FROM message_poll WHERE message_row_id IN (${ph(pollIds)})`,
      pollIds,
    );
    const pollOptions = safeQueryAll(
      `SELECT _id, message_row_id, option_name, vote_total
       FROM message_poll_option
       WHERE message_row_id IN (${ph(pollIds)})
       ORDER BY _id ASC`,
      pollIds,
    );
    const pollVotes = safeQueryAll(
      `SELECT
         mao.parent_message_row_id,
         mao.from_me,
         mao.sender_jid_row_id,
         pvso.message_poll_option_id,
         COALESCE(j2.user, j.user) AS voter_user
       FROM message_add_on mao
       JOIN message_add_on_poll_vote pv ON pv.message_add_on_row_id = mao._id
       JOIN message_add_on_poll_vote_selected_option pvso ON pvso.message_add_on_row_id = mao._id
       LEFT JOIN jid j ON j._id = mao.sender_jid_row_id
       LEFT JOIN jid_map jm ON jm.lid_row_id = mao.sender_jid_row_id
       LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
       WHERE mao.parent_message_row_id IN (${ph(pollIds)})`,
      pollIds,
    );

    const votersByOption = new Map();
    for (const v of pollVotes) {
      if (!votersByOption.has(v.message_poll_option_id)) {
        votersByOption.set(v.message_poll_option_id, []);
      }
      const voterName =
        v.from_me === 1
          ? 'Me'
          : getDisplayName({ jidRowId: v.sender_jid_row_id, user: v.voter_user }) || 'Unknown';
      const arr = votersByOption.get(v.message_poll_option_id);
      if (!arr.includes(voterName)) arr.push(voterName);
    }

    const optsByMsg = new Map();
    for (const o of pollOptions) {
      if (!optsByMsg.has(o.message_row_id)) optsByMsg.set(o.message_row_id, []);
      const voters = votersByOption.get(o._id) || [];
      optsByMsg.get(o.message_row_id).push({
        id: o._id,
        name: o.option_name,
        vote_total: Math.max(o.vote_total || 0, voters.length),
        voters,
      });
    }

    for (const p of polls) {
      const msg = byId.get(p.message_row_id);
      if (msg) {
        msg.poll = {
          selectable_options_count: p.selectable_options_count,
          options: optsByMsg.get(p.message_row_id) || [],
        };
      }
    }
  }

  // 10. Events
  if (eventIds.length > 0) {
    const events = safeQueryAll(
      `SELECT message_row_id, is_canceled, name, description, location_latitude, location_longitude,
              location_name, location_address, join_link, start_time, end_time
       FROM message_event WHERE message_row_id IN (${ph(eventIds)})`,
      eventIds,
    );
    const responses = safeQueryAll(
      `SELECT
         mao.parent_message_row_id,
         mao.from_me,
         mao.sender_jid_row_id,
         er.response,
         er.extra_guest_count,
         COALESCE(j2.user, j.user) AS responder_user
       FROM message_add_on mao
       JOIN message_add_on_event_response er ON er.message_add_on_row_id = mao._id
       LEFT JOIN jid j ON j._id = mao.sender_jid_row_id
       LEFT JOIN jid_map jm ON jm.lid_row_id = mao.sender_jid_row_id
       LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
       WHERE mao.parent_message_row_id IN (${ph(eventIds)})`,
      eventIds,
    );
    const respByMsg = new Map();
    for (const r of responses) {
      if (!respByMsg.has(r.parent_message_row_id)) respByMsg.set(r.parent_message_row_id, []);
      respByMsg.get(r.parent_message_row_id).push({
        response: r.response,
        extra_guest_count: r.extra_guest_count || 0,
        from_me: r.from_me === 1,
        sender_name:
          r.from_me === 1
            ? 'Me'
            : getDisplayName({ jidRowId: r.sender_jid_row_id, user: r.responder_user }) || 'Unknown',
      });
    }
    for (const ev of events) {
      const msg = byId.get(ev.message_row_id);
      if (msg) {
        msg.event = {
          ...ev,
          is_canceled: ev.is_canceled === 1,
          responses: respByMsg.get(ev.message_row_id) || [],
        };
      }
    }
  }

  // 11. Locations
  if (locationIds.length > 0) {
    const locs = safeQueryAll(
      `SELECT message_row_id, latitude, longitude, place_name, place_address, url,
              live_location_share_duration, live_location_final_latitude, live_location_final_longitude
       FROM message_location WHERE message_row_id IN (${ph(locationIds)})`,
      locationIds,
    );
    for (const loc of locs) {
      const msg = byId.get(loc.message_row_id);
      if (msg) msg.location = loc;
    }
  }

  // 12. vCards / Contacts
  if (vcardIds.length > 0) {
    const vcards = safeQueryAll(
      `SELECT message_row_id, vcard FROM message_vcard WHERE message_row_id IN (${ph(vcardIds)})`,
      vcardIds,
    );
    for (const vc of vcards) {
      const msg = byId.get(vc.message_row_id);
      if (!msg) continue;
      if (!msg.vcards) msg.vcards = [];
      msg.vcards.push(parseVcard(vc.vcard));
    }
  }

  // 13. In-chat Call logs
  if (callIds.length > 0) {
    const calls = safeQueryAll(
      `SELECT
         mcl.message_row_id,
         cl.video_call,
         cl.duration,
         cl.call_result,
         cl.from_me AS call_from_me,
         cl.call_type,
         cl.group_jid_row_id
       FROM message_call_log mcl
       JOIN call_log cl ON cl._id = mcl.call_log_row_id
       WHERE mcl.message_row_id IN (${ph(callIds)})`,
      callIds,
    );
    for (const c of calls) {
      const msg = byId.get(c.message_row_id);
      if (msg) {
        msg.call = {
          video_call: c.video_call === 1,
          duration: c.duration || 0,
          call_result: c.call_result,
          from_me: c.call_from_me === 1,
          is_group_call: Boolean(c.group_jid_row_id && c.group_jid_row_id > 0),
        };
      }
    }
  }

  // 14. Albums (type 99) + mark child messages in same page
  if (albumIds.length > 0) {
    const albums = safeQueryAll(
      `SELECT message_row_id, image_count, video_count FROM message_album WHERE message_row_id IN (${ph(albumIds)})`,
      albumIds,
    );
    const albumChildren = safeQueryAll(
      `SELECT
         ma.parent_message_row_id,
         ma.child_message_row_id,
         m.message_type,
         m.text_data,
         mm.file_path,
         mm.width,
         mm.height,
         mm.media_caption,
         mm.mime_type
       FROM message_association ma
       JOIN message m ON m._id = ma.child_message_row_id
       LEFT JOIN message_media mm ON mm.message_row_id = m._id
       WHERE ma.association_type = 2
         AND ma.parent_message_row_id IN (${ph(albumIds)})
       ORDER BY ma.child_message_row_id ASC`,
      albumIds,
    );

    const childrenByParent = new Map();
    for (const ch of albumChildren) {
      if (!childrenByParent.has(ch.parent_message_row_id)) {
        childrenByParent.set(ch.parent_message_row_id, []);
      }
      childrenByParent.get(ch.parent_message_row_id).push({
        _id: ch.child_message_row_id,
        message_type: ch.message_type,
        file_path: ch.file_path,
        width: ch.width,
        height: ch.height,
        text_data: ch.text_data,
        media_caption: ch.media_caption,
        mime_type: ch.mime_type,
      });
      const childInPage = byId.get(ch.child_message_row_id);
      if (childInPage) {
        childInPage.album_parent_id = ch.parent_message_row_id;
      }
    }

    for (const al of albums) {
      const msg = byId.get(al.message_row_id);
      if (msg) {
        msg.album = {
          image_count: al.image_count || 0,
          video_count: al.video_count || 0,
          items: childrenByParent.get(al.message_row_id) || [],
        };
      }
    }
  }

  // 15. View-once media
  if (viewOnceIds.length > 0) {
    const voRows = safeQueryAll(
      `SELECT message_row_id, state FROM message_view_once_media WHERE message_row_id IN (${ph(viewOnceIds)})`,
      viewOnceIds,
    );
    for (const v of voRows) {
      const msg = byId.get(v.message_row_id);
      if (msg) msg.view_once = { state: v.state };
    }
  }

  // 16. Audio waveforms
  if (audioIds.length > 0) {
    const audioRows = safeQueryAll(
      `SELECT message_row_id, waveform, transcription_status
       FROM audio_data WHERE message_row_id IN (${ph(audioIds)})`,
      audioIds,
    );
    for (const a of audioRows) {
      const msg = byId.get(a.message_row_id);
      if (!msg) continue;
      if (a.waveform && Buffer.isBuffer(a.waveform)) {
        msg.audio_waveform = Array.from(a.waveform);
      }
      if (a.transcription_status !== null && a.transcription_status !== undefined) {
        msg.transcription_status = a.transcription_status;
      }
    }
  }

  // 17. Business / Template / Interactive UI messages
  if (templateIds.length > 0) {
    const tplRows = safeQueryAll(
      `SELECT message_row_id, content_text_data, footer_text_data
       FROM message_template WHERE message_row_id IN (${ph(templateIds)})`,
      templateIds,
    );
    for (const t of tplRows) {
      const msg = byId.get(t.message_row_id);
      if (msg) {
        msg.template = {
          content: t.content_text_data,
          footer: t.footer_text_data,
          buttons: [],
        };
      }
    }

    const btnRows = safeQueryAll(
      `SELECT message_row_id, text_data, extra_data
       FROM message_template_button WHERE message_row_id IN (${ph(templateIds)})`,
      templateIds,
    );
    for (const b of btnRows) {
      const msg = byId.get(b.message_row_id);
      if (!msg) continue;
      if (!msg.template) msg.template = { content: null, footer: null, buttons: [] };
      if (b.text_data) msg.template.buttons.push({ text: b.text_data, extra: b.extra_data });
    }

    const uiRows = safeQueryAll(
      `SELECT message_row_id, element_type, element_content, description, footer_text, button_text
       FROM message_ui_elements WHERE message_row_id IN (${ph(templateIds)})`,
      templateIds,
    );
    for (const u of uiRows) {
      const msg = byId.get(u.message_row_id);
      if (!msg) continue;
      if (!msg.template) msg.template = { content: null, footer: null, buttons: [] };
      if (!msg.template.content && u.description) msg.template.content = u.description;
      if (!msg.template.footer && u.footer_text) msg.template.footer = u.footer_text;
      if (u.button_text) msg.template.buttons.push({ text: u.button_text });
    }
  }

  // 18. Revoked / Deleted by Admin
  if (revokedIds.length > 0) {
    const revRows = safeQueryAll(
      `SELECT mr.message_row_id, mr.admin_jid_row_id, mr.revoke_timestamp,
              COALESCE(j2.user, j.user) AS admin_user
       FROM message_revoked mr
       LEFT JOIN jid j ON j._id = mr.admin_jid_row_id
       LEFT JOIN jid_map jm ON jm.lid_row_id = mr.admin_jid_row_id
       LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
       WHERE mr.message_row_id IN (${ph(revokedIds)})`,
      revokedIds,
    );
    for (const r of revRows) {
      const msg = byId.get(r.message_row_id);
      if (msg) {
        msg.revoked = {
          admin_name: r.admin_jid_row_id
            ? getDisplayName({ jidRowId: r.admin_jid_row_id, user: r.admin_user })
            : null,
          revoke_timestamp: r.revoke_timestamp,
        };
      }
    }
  }

  // 19. System message rich details
  if (systemIds.length > 0) {
    const ensureSys = (id) => {
      const msg = byId.get(id);
      if (!msg) return null;
      if (!msg.system_info) msg.system_info = {};
      return msg.system_info;
    };

    for (const r of safeQueryAll(
      `SELECT message_row_id, is_me_joined FROM message_system_group WHERE message_row_id IN (${ph(systemIds)})`,
      systemIds,
    )) {
      const s = ensureSys(r.message_row_id);
      if (s) s.is_me_joined = r.is_me_joined === 1;
    }

    for (const r of safeQueryAll(
      `SELECT message_row_id, old_data FROM message_system_value_change WHERE message_row_id IN (${ph(systemIds)})`,
      systemIds,
    )) {
      const s = ensureSys(r.message_row_id);
      if (s) s.old_data = r.old_data;
    }

    for (const r of safeQueryAll(
      `SELECT p.message_row_id, p.user_jid_row_id, COALESCE(j2.user, j.user) AS p_user
       FROM message_system_chat_participant p
       LEFT JOIN jid j ON j._id = p.user_jid_row_id
       LEFT JOIN jid_map jm ON jm.lid_row_id = p.user_jid_row_id
       LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
       WHERE p.message_row_id IN (${ph(systemIds)})`,
      systemIds,
    )) {
      const s = ensureSys(r.message_row_id);
      if (!s) continue;
      if (!s.participants) s.participants = [];
      const name = getDisplayName({ jidRowId: r.user_jid_row_id, user: r.p_user });
      if (name && !s.participants.includes(name)) s.participants.push(name);
    }

    for (const r of safeQueryAll(
      `SELECT nc.message_row_id,
              COALESCE(jo2.user, jo.user) AS old_user,
              COALESCE(jn2.user, jn.user) AS new_user
       FROM message_system_number_change nc
       LEFT JOIN jid jo ON jo._id = nc.old_jid_row_id
       LEFT JOIN jid_map jmo ON jmo.lid_row_id = nc.old_jid_row_id
       LEFT JOIN jid jo2 ON jo2._id = jmo.jid_row_id
       LEFT JOIN jid jn ON jn._id = nc.new_jid_row_id
       LEFT JOIN jid_map jmn ON jmn.lid_row_id = nc.new_jid_row_id
       LEFT JOIN jid jn2 ON jn2._id = jmn.jid_row_id
       WHERE nc.message_row_id IN (${ph(systemIds)})`,
      systemIds,
    )) {
      const s = ensureSys(r.message_row_id);
      if (s) {
        s.old_number = r.old_user ? `+${r.old_user}` : null;
        s.new_number = r.new_user ? `+${r.new_user}` : null;
      }
    }

    for (const r of safeQueryAll(
      `SELECT message_row_id, device_added_count, device_removed_count
       FROM message_system_device_change WHERE message_row_id IN (${ph(systemIds)})`,
      systemIds,
    )) {
      const s = ensureSys(r.message_row_id);
      if (s) {
        s.device_added_count = r.device_added_count || 0;
        s.device_removed_count = r.device_removed_count || 0;
      }
    }

    for (const r of safeQueryAll(
      `SELECT message_row_id, old_username, new_username, display_name
       FROM message_system_username_change WHERE message_row_id IN (${ph(systemIds)})`,
      systemIds,
    )) {
      const s = ensureSys(r.message_row_id);
      if (s) {
        s.old_username = r.old_username;
        s.new_username = r.new_username;
        s.display_name = r.display_name;
      }
    }

    for (const r of safeQueryAll(
      `SELECT message_row_id, business_name, privacy_message_type
       FROM message_system_business_state WHERE message_row_id IN (${ph(systemIds)})`,
      systemIds,
    )) {
      const s = ensureSys(r.message_row_id);
      if (s) {
        s.business_name = r.business_name;
        s.privacy_message_type = r.privacy_message_type;
      }
    }

    for (const r of safeQueryAll(
      `SELECT message_row_id, is_blocked FROM message_system_block_contact WHERE message_row_id IN (${ph(systemIds)})`,
      systemIds,
    )) {
      const s = ensureSys(r.message_row_id);
      if (s) s.is_blocked = r.is_blocked === 1;
    }

    for (const r of safeQueryAll(
      `SELECT message_row_id, event_name FROM message_system_event_updates WHERE message_row_id IN (${ph(systemIds)})`,
      systemIds,
    )) {
      const s = ensureSys(r.message_row_id);
      if (s) s.event_name = r.event_name;
    }

    for (const r of safeQueryAll(
      `SELECT message_row_id, is_video_call FROM message_system_linked_group_call WHERE message_row_id IN (${ph(systemIds)})`,
      systemIds,
    )) {
      const s = ensureSys(r.message_row_id);
      if (s) s.is_video_call = r.is_video_call === 1;
    }
  }

  // 20. Quoted extras (location, vcard, text preview)
  if (quotedIds.length > 0) {
    for (const r of safeQueryAll(
      `SELECT message_row_id, place_name, latitude, longitude FROM message_quoted_location WHERE message_row_id IN (${ph(quotedIds)})`,
      quotedIds,
    )) {
      const msg = byId.get(r.message_row_id);
      if (msg?.quoted) msg.quoted.place_name = r.place_name || `${r.latitude?.toFixed(4)}, ${r.longitude?.toFixed(4)}`;
    }
    for (const r of safeQueryAll(
      `SELECT message_row_id, vcard FROM message_quoted_vcard WHERE message_row_id IN (${ph(quotedIds)})`,
      quotedIds,
    )) {
      const msg = byId.get(r.message_row_id);
      if (msg?.quoted) msg.quoted.vcard_name = parseVcard(r.vcard).fn;
    }
    for (const r of safeQueryAll(
      `SELECT message_row_id, page_title, url FROM message_quoted_text WHERE message_row_id IN (${ph(quotedIds)})`,
      quotedIds,
    )) {
      const msg = byId.get(r.message_row_id);
      if (msg?.quoted && (r.page_title || r.url)) {
        msg.quoted.link_title = r.page_title || r.url;
      }
    }
    for (const r of safeQueryAll(
      `SELECT
         mqm.message_row_id,
         mqm.jid_row_id,
         j.user AS raw_user,
         COALESCE(j2.user, j.user) AS resolved_user
       FROM message_quoted_mentions mqm
       LEFT JOIN jid j ON j._id = mqm.jid_row_id
       LEFT JOIN jid_map jm ON jm.lid_row_id = mqm.jid_row_id
       LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
       WHERE mqm.message_row_id IN (${ph(quotedIds)})`,
      quotedIds,
    )) {
      const msg = byId.get(r.message_row_id);
      if (!msg?.quoted) continue;
      if (!msg.quoted.mentions) msg.quoted.mentions = [];
      const name =
        getDisplayName({ jidRowId: r.jid_row_id, user: r.resolved_user }) ||
        r.resolved_user ||
        r.raw_user;
      msg.quoted.mentions.push({
        raw_user: r.raw_user,
        user: r.resolved_user,
        display_name: name,
      });
    }
  }

  return messages;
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
  res.status(200).json({ messages: hydrateMessages(data.map(formatMessageRow)) });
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
    messages: hydrateMessages(rows.map(formatMessageRow)),
    hasOlder,
    hasNewer,
    targetId,
  });
};

// GET /v1/messages/:id/receipts — per-recipient delivered/read/played timestamps
export const messageReceiptsPage = (req, res) => {
  const msgId = Number(req.params.id);
  if (!Number.isFinite(msgId)) {
    return res.status(400).json({ error: 'Invalid message id' });
  }
  const rows = safeQueryAll(
    `SELECT
       ru.receipt_user_jid_row_id,
       ru.receipt_timestamp,
       ru.read_timestamp,
       ru.played_timestamp,
       COALESCE(j2.user, j.user) AS user
     FROM receipt_user ru
     LEFT JOIN jid j ON j._id = ru.receipt_user_jid_row_id
     LEFT JOIN jid_map jm ON jm.lid_row_id = ru.receipt_user_jid_row_id
     LEFT JOIN jid j2 ON j2._id = jm.jid_row_id
     WHERE ru.message_row_id = ?
     ORDER BY COALESCE(ru.read_timestamp, ru.receipt_timestamp) DESC`,
    [msgId],
  );
  const receipts = rows.map((r) => ({
    name: getDisplayName({ jidRowId: r.receipt_user_jid_row_id, user: r.user }) || 'Unknown',
    delivered_timestamp: r.receipt_timestamp || null,
    read_timestamp: r.read_timestamp || null,
    played_timestamp: r.played_timestamp || null,
  }));
  return res.status(200).json({ receipts });
};
