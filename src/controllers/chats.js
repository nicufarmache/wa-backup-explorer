import Model from '../models/model';

const chatsModel = new Model('chat_list');

export const chatsPage = (req, res) => {
  const data = chatsModel.all('_id, key_remote_jid, subject, sort_timestamp, creation', 'ORDER BY sort_timestamp DESC');
  res.status(200).json({ chats: data });
};
