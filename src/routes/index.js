import express from 'express';
import {
  indexPage,
  messagesPage,
  chatsPage,
  contactsPage,
} from '../controllers';

const indexRouter = express.Router();

indexRouter.get('/', indexPage);
indexRouter.get('/messages/:remote/:start/:count', messagesPage);
indexRouter.get('/chats', chatsPage);
indexRouter.get('/contacts', contactsPage);

export default indexRouter;
