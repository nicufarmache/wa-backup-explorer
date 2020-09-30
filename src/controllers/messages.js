import Model from '../models/model';
import { contacts } from '../models/contacts';

const messagesModel = new Model('messages LEFT JOIN message_media on messages._id = message_media.message_row_id');

export const messagesPage = (req, res) => {
  const data = messagesModel.all(`
    _id,
    key_remote_jid,
    key_from_me,
    status,
    data,
    timestamp,
    media_url,
    media_mime_type,
    messages.media_name,
    messages.media_caption,
    messages.media_duration,
    latitude,
    longitude,
    remote_resource,
    raw_data,
    thumb_image,
    file_path,
    file_size,
    face_x,
    face_y,
    width,
    height
  `, `
    WHERE key_remote_jid='${req.params.remote}'
    ORDER BY "_id" DESC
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
