import express from 'express';
import {
  indexPage,
  messagesPage,
  chatMessagesPage,
  chatsPage,
  contactsPage,
  chatTimelinePage,
  searchPage,
  mediaPage,
  starredPage,
  onThisDayPage,
  statsPage,
  exportChatPage,
} from '../controllers/index.js';

const indexRouter = express.Router();

indexRouter.get('/', indexPage);
indexRouter.get('/messages/:id/:start/:count', messagesPage);
indexRouter.get('/chats', chatsPage);
indexRouter.get('/chats/:id/messages', chatMessagesPage);
indexRouter.get('/chats/:id/timeline', chatTimelinePage);
indexRouter.get('/chats/:id/export', exportChatPage);
indexRouter.get('/contacts', contactsPage);
indexRouter.get('/search', searchPage);
indexRouter.get('/media', mediaPage);
indexRouter.get('/starred', starredPage);
indexRouter.get('/on-this-day', onThisDayPage);
indexRouter.get('/stats', statsPage);

export default indexRouter;
