import Model from '../models/model.js';
import { contacts } from '../models/contacts.js';

const chatsModel = new Model(`
  chat_view
  LEFT JOIN jid ON jid._id = chat_view.jid_row_id
  LEFT JOIN jid_map ON jid_map.lid_row_id = chat_view.jid_row_id
  LEFT JOIN jid as jid2 ON jid2._id = jid_map.jid_row_id
`);

export const chatsPage = (req, res) => {
  const data = chatsModel.all(`
    chat_view._id,
    jid.raw_string as user,
    jid2.user as user2,
    chat_view.subject,
    chat_view.sort_timestamp,
    chat_view.created_timestamp`,
    `ORDER BY chat_view.sort_timestamp DESC`);
  contacts.onReady(() => {
    const dataWithContacts = data.map(line => {
      const newLine = line;
      console.log(newLine);
      if (newLine.subject === null) {
        const id = contacts.match(line.user2 ?? line.user?.split('@')?.[0] ?? null);
        if (id !== null) {
          newLine.contact = {
            id,
            name: contacts.list[id].name,
          };
        }
      }

      if (newLine?.user2) {
        newLine.user = newLine?.user2;
      }
  
      delete newLine?.user2;
      
      return newLine;
    });
    res.status(200).json({ chats: dataWithContacts });
  });
};
