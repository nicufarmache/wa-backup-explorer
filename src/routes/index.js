import express from 'express';
import {
  indexPage,
  messagesPage,
  chatsPage,
} from '../controllers';

const indexRouter = express.Router();

indexRouter.get('/', indexPage);
indexRouter.get('/messages/:remote/:start/:count', messagesPage);
indexRouter.get('/chats', chatsPage);

export default indexRouter;
