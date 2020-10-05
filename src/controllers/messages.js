import Model from '../models/model';
import { contacts } from '../models/contacts';

const messagesModel = new Model(`
  messages
  LEFT JOIN message_media on messages._id = message_media.message_row_id
  LEFT JOIN messages_quotes on messages.quoted_row_id = messages_quotes._id
`);

export const messagesPage = (req, res) => {
  const data = messagesModel.all(`
    messages._id,
    messages.key_remote_jid,
    messages.key_from_me,
    messages.status,
    messages.data,
    messages.quoted_row_id,
    messages.timestamp,
    messages.media_wa_type,
    messages.media_url,
    messages.media_mime_type,
    messages.media_name,
    messages.media_caption,
    messages.media_duration,
    messages.latitude,
    messages.longitude,
    messages.remote_resource,
    messages.raw_data,
    messages.thumb_image,
    messages_quotes._id AS quote_id,
    messages_quotes.key_remote_jid AS quote_key_remote_jid,
    messages_quotes.key_from_me AS quote_key_from_me,
    messages_quotes.status AS quote_status,
    messages_quotes.data AS quote_data,
    messages_quotes.quoted_row_id AS quote_quoted_row_id,
    messages_quotes.timestamp AS quote_timestamp,
    messages_quotes.media_wa_type AS quote_media_wa_type,
    messages_quotes.media_url AS quote_media_url,
    messages_quotes.media_mime_type AS quote_media_mime_type,
    messages_quotes.media_name AS quote_media_name,
    messages_quotes.media_caption AS quote_media_caption,
    messages_quotes.media_duration AS quote_media_duration,
    messages_quotes.latitude AS quote_latitude,
    messages_quotes.longitude AS quote_longitude,
    messages_quotes.remote_resource AS quote_remote_resource,
    messages_quotes.raw_data AS quote_raw_data,
    messages_quotes.thumb_image AS quote_thumb_image,
    message_media.file_path,
    message_media.file_size,
    message_media.face_x,
    message_media.face_y,
    message_media.width,
    message_media.height
  `, `
    WHERE messages.key_remote_jid='${req.params.remote}'
    ORDER BY messages._id DESC
    LIMIT ${req.params.start}, ${req.params.count}
  `);

  contacts.onReady(() => {
    const dataWithContacts = data.map(line => {
      const newLine = line;
      if (line.remote_resource) {
        const id = contacts.match(line.remote_resource.split('@')[0]);
        if (id) {
          newLine.contact = {
            id,
            name: contacts.list[id].name,
          };
        }
      }
      return newLine;
    });
    res.status(200).json({ messages: dataWithContacts });
  });

  // thumb_image is JPEG with extra header pic starts at 0x1B
};
