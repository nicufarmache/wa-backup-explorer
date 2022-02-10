import Model from '../models/model';
import { contacts } from '../models/contacts';

const chatsModel = new Model('chat_view');

export const chatsPage = (req, res) => {
  const data = chatsModel.all('_id, raw_string_jid, subject, sort_timestamp, created_timestamp', 'ORDER BY sort_timestamp DESC');
  contacts.onReady(() => {
    const dataWithContacts = data.map(line => {
      const newLine = line;
      if (newLine.subject === null) {
        const id = contacts.match(line.raw_string_jid.split('@')[0]);
        if (id) {
          newLine.contact = {
            id,
            name: contacts.list[id].name,
          };
        }
      }
      return newLine;
    });
    res.status(200).json({ chats: dataWithContacts });
  });
};
