<script lang="ts">
  import { onMount } from 'svelte';
  import NavRail from '../components/NavRail.svelte';
  import Chats from './Chats.svelte';
  import Messages from './Messages.svelte';
  import SearchPanel from '../components/SearchPanel.svelte';
  import MediaGallery from '../components/MediaGallery.svelte';
  import StarredView from './StarredView.svelte';
  import MemoriesView from './MemoriesView.svelte';
  import StatsView from './StatsView.svelte';
  import Lightbox from '../components/Lightbox.svelte';
  import { appState, applyTheme, jumpToMessage, selectChat } from '../state.svelte';
  import { formatShortDate, getInitials } from '../utils/messages';
  import { TYPE } from '../consts';
  import type { ApiChat, ChatItem, Contact } from '../types';

  const formatPreview = (chat: ApiChat): string => {
    const prefix = chat.last_message_from_me === 1 ? 'You: ' : '';
    if (chat.last_message_text) return `${prefix}${chat.last_message_text}`;
    switch (chat.last_message_type) {
      case TYPE.IMAGE: return `${prefix}📷 Photo`;
      case TYPE.VIDEO: return `${prefix}🎬 Video`;
      case TYPE.AUDIO: return `${prefix}🎤 Voice message`;
      case TYPE.GIF: return `${prefix}GIF`;
      case TYPE.STICKER: return `${prefix}Sticker`;
      case TYPE.FILE: return `${prefix}📄 Document`;
      case TYPE.DELETED: return 'This message was deleted';
      default: return '';
    }
  };

  const applyHashRoute = () => {
    const hash = window.location.hash;
    const msgMatch = hash.match(/^#\/chat\/(\d+)\/msg\/(\d+)$/);
    if (msgMatch) {
      jumpToMessage({ chatId: Number(msgMatch[1]), messageId: Number(msgMatch[2]) });
      return true;
    }
    const chatMatch = hash.match(/^#\/chat\/(\d+)$/);
    if (chatMatch) {
      selectChat(Number(chatMatch[1]));
      return true;
    }
    return false;
  };

  onMount(() => {
    applyTheme(appState.theme);

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemThemeChange = () => {
      if (appState.theme === 'system') applyTheme('system');
    };
    mediaQuery.addEventListener('change', onSystemThemeChange);

    const init = async () => {
      try {
        const [contactsRes, chatsRes] = await Promise.all([
          fetch('/v1/contacts'),
          fetch('/v1/chats'),
        ]);
        const contactsData: { contacts: Contact[] } = await contactsRes.json();
        const chatsData: { chats: ApiChat[] } = await chatsRes.json();

        appState.contacts = contactsData.contacts;
        appState.chats = chatsData.chats.map((dbLine, idx): ChatItem => {
          const isChat = dbLine.subject !== null;
          let name = '+' + (dbLine.user?.split('@')[0] ?? '');
          if (isChat && dbLine.subject) {
            name = dbLine.subject;
          } else if (dbLine.contact) {
            name = dbLine.contact.name;
          }
          return {
            id: dbLine._id,
            isChat,
            name,
            initials: getInitials(name),
            color: `hsl(${(idx * 97) % 360}, 52%, 44%)`,
            lastMessageTime: formatShortDate(dbLine.sort_timestamp),
            lastMessagePreview: formatPreview(dbLine),
            sortTimestamp: dbLine.sort_timestamp,
            firstTimestamp: dbLine.first_timestamp ?? null,
            messageCount: dbLine.message_count ?? 0,
            archived: dbLine.archived === 1,
          };
        });

        const routed = applyHashRoute();
        if (!routed && appState.chats.length > 0 && appState.selectedChatId === null) {
          selectChat(appState.chats[0].id);
        }
      } catch (error) {
        console.error(error);
      }
    };

    void init();

    return () => {
      mediaQuery.removeEventListener('change', onSystemThemeChange);
    };
  });

  const handleGlobalKeydown = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      appState.activeNav = appState.activeNav === 'search' ? 'chats' : 'search';
    }
  };
</script>

<svelte:window onkeydown={handleGlobalKeydown} onhashchange={applyHashRoute} />

<div class="flex h-screen w-screen overflow-hidden">
  <NavRail />

  {#if appState.contacts}
    {#if appState.activeNav === 'chats'}
      <Chats />
      <Messages />
    {:else if appState.activeNav === 'search'}
      <div class="flex-1 overflow-hidden">
        <SearchPanel />
      </div>
    {:else if appState.activeNav === 'media'}
      <div class="flex-1 overflow-hidden">
        <MediaGallery />
      </div>
    {:else if appState.activeNav === 'starred'}
      <StarredView />
    {:else if appState.activeNav === 'memories'}
      <MemoriesView />
    {:else if appState.activeNav === 'stats'}
      <StatsView />
    {/if}
  {:else}
    <div class="flex flex-1 items-center justify-center text-sm text-black/50 dark:text-white/50">
      Loading WhatsApp Backup Explorer...
    </div>
  {/if}
</div>

<Lightbox />
