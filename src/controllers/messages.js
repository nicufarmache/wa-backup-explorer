import Model from '../models/model';

const messagesModel = new Model('messages LEFT JOIN message_media on messages._id = message_media.message_row_id');

export const messagesPage = (req, res) => {
  const data = messagesModel.all('*', 'ORDER BY "_id" DESC LIMIT 0, 100');
  res.status(200).json({ messages: data });
};
