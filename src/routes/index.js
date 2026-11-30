import express from 'express';
import {
  indexPage,
  messagesPage,
  chatMessagesPage,
  messageReceiptsPage,
  chatsPage,
  chatInfoPage,
  contactsPage,
  chatTimelinePage,
  searchPage,
  mediaPage,
  starredPage,
  onThisDayPage,
  statsPage,
  exportChatPage,
  callsPage,
  statusesPage,
} from '../controllers/index.js';

const indexRouter = express.Router();

indexRouter.get('/', indexPage);
indexRouter.get('/messages/:id/:start/:count', messagesPage);
indexRouter.get('/messages/:id/receipts', messageReceiptsPage);
indexRouter.get('/chats', chatsPage);
indexRouter.get('/chats/:id/info', chatInfoPage);
indexRouter.get('/chats/:id/messages', chatMessagesPage);
indexRouter.get('/chats/:id/timeline', chatTimelinePage);
indexRouter.get('/chats/:id/export', exportChatPage);
indexRouter.get('/contacts', contactsPage);
indexRouter.get('/search', searchPage);
indexRouter.get('/media', mediaPage);
indexRouter.get('/starred', starredPage);
indexRouter.get('/on-this-day', onThisDayPage);
indexRouter.get('/stats', statsPage);
indexRouter.get('/calls', callsPage);
indexRouter.get('/statuses', statusesPage);

export default indexRouter;
