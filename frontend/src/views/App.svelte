<script lang="ts">
  import { onMount } from 'svelte';
  import NavRail from '../components/NavRail.svelte';
  import Chats from './Chats.svelte';
  import Messages from './Messages.svelte';
  import CallsView from './CallsView.svelte';
  import StatusesView from './StatusesView.svelte';
  import SearchPanel from '../components/SearchPanel.svelte';
  import MediaGallery from '../components/MediaGallery.svelte';
  import StarredView from './StarredView.svelte';
  import MemoriesView from './MemoriesView.svelte';
  import StatsView from './StatsView.svelte';
  import Lightbox from '../components/Lightbox.svelte';
  import { appState, applyTheme, jumpToMessage, selectChat } from '../state.svelte';
  import { formatShortDate, getInitials } from '../utils/messages';
  import { TYPE } from '../consts';
  import type { ApiChat, ChatItem, ChatLabel, Contact } from '../types';

  const formatPreview = (chat: ApiChat): string => {
    const prefix = chat.last_message_from_me === 1 ? 'You: ' : '';
    if (chat.last_message_text) return `${prefix}${chat.last_message_text}`;
    switch (chat.last_message_type) {
      case TYPE.IMAGE: return `${prefix}📷 Photo`;
      case TYPE.VIDEO: return `${prefix}🎬 Video`;
      case TYPE.VIDEO_NOTE: return `${prefix}🎥 Video note`;
      case TYPE.AUDIO: return `${prefix}🎤 Voice message`;
      case TYPE.GIF: return `${prefix}GIF`;
      case TYPE.STICKER: return `${prefix}Sticker`;
      case TYPE.FILE: return `${prefix}📄 Document`;
      case TYPE.POLL: return `${prefix}📊 Poll`;
      case TYPE.EVENT: return `${prefix}📅 Event`;
      case TYPE.LOCATION:
      case TYPE.LIVE_LOCATION: return `${prefix}📍 Location`;
      case TYPE.CONTACT:
      case TYPE.MULTI_CONTACT: return `${prefix}👤 Contact`;
      case TYPE.CALL:
      case TYPE.MISSED_CALL:
      case TYPE.CALL_LOG: return `${prefix}📞 Call`;
      case TYPE.ALBUM: return `${prefix}🖼️ Album`;
      case TYPE.VIEW_ONCE_IMAGE:
      case TYPE.VIEW_ONCE_VIDEO:
      case TYPE.VIEW_ONCE_AUDIO: return `${prefix}① View-once media`;
      case TYPE.DELETED:
      case TYPE.ADMIN_REVOKED: return 'This message was deleted';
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
        const chatsData: { chats: ApiChat[]; labels?: ChatLabel[] } = await chatsRes.json();

        appState.contacts = contactsData.contacts;
        appState.labels = chatsData.labels ?? [];
        appState.chats = chatsData.chats.map((dbLine, idx): ChatItem => {
          const chatKind = dbLine.chat_kind ?? (dbLine.subject !== null ? 'group' : 'direct');
          const isChat = chatKind === 'group' || chatKind === 'community' || chatKind === 'channel';
          let name = '+' + (dbLine.user?.split('@')[0] ?? '');
          if (dbLine.subject) {
            name = dbLine.subject;
          } else if (dbLine.contact) {
            name = dbLine.contact.name;
          } else if (dbLine.display_name) {
            name = dbLine.display_name;
          }
          return {
            id: dbLine._id,
            isChat,
            chatKind,
            name,
            initials: getInitials(name),
            color: `hsl(${(idx * 97) % 360}, 52%, 44%)`,
            lastMessageTime: formatShortDate(dbLine.sort_timestamp),
            lastMessagePreview: formatPreview(dbLine),
            sortTimestamp: dbLine.sort_timestamp,
            firstTimestamp: dbLine.first_timestamp ?? null,
            messageCount: dbLine.message_count ?? 0,
            archived: dbLine.archived === 1,
            hidden: dbLine.hidden === 1,
            ephemeralExpiration: dbLine.ephemeral_expiration ?? 0,
            groupMemberCount: dbLine.group_member_count ?? 0,
            labels: dbLine.labels ?? [],
          };
        });

        const routed = applyHashRoute();
        if (!routed && appState.chats.length > 0 && appState.selectedChatId === null) {
          const firstVisible = appState.chats.find((c) => !c.hidden) ?? appState.chats[0];
          selectChat(firstVisible.id);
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
    {:else if appState.activeNav === 'calls'}
      <CallsView />
    {:else if appState.activeNav === 'statuses'}
      <StatusesView />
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
