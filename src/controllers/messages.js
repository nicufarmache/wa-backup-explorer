import Model from '../models/model';

const messagesModel = new Model('messages');

export const messagesPage = (req, res) => {
  const data = messagesModel.all('_id, key_remote_jid, data', 'ORDER BY _id DESC limit 1000');
  res.status(200).json({ messages: data });
};
