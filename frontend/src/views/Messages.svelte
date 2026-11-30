<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { processMessages } from '../utils/messages';
  import { appState } from '../state.svelte';
  import Message from '../components/Message.svelte';
  import type { ApiMessage, ChatItem, MessageData } from '../types';

  let { selectedChat }: { selectedChat: ChatItem | null } = $props();

  let messageList = $state<MessageData[]>([]);
  let chatName = $state('');
  let limit = 0;
  const limitStep = 100;
  let hasMore = false;
  let isLoading = false;
  let containerEl = $state<HTMLDivElement | null>(null);

  const loadMore = async (chat: ChatItem, isFirst: boolean) => {
    if (isLoading) return;
    isLoading = true;
    hasMore = false;

    limit = isFirst ? limitStep : limit + limitStep;
    chatName = chat.name;

    const previousScrollHeight = containerEl?.scrollHeight ?? 0;
    const previousScrollTop = containerEl?.scrollTop ?? 0;

    try {
      const response = await fetch(`/v1/messages/${chat.id}/0/${limit}`);
      const data: { messages: ApiMessage[] } = await response.json();

      // Ignore stale responses if the user switched chats while fetching
      if (selectedChat?.id !== chat.id) return;

      messageList = processMessages(data.messages, appState.contacts ?? []);
      hasMore = data.messages.length >= limit;

      await tick();
      if (containerEl) {
        if (isFirst) {
          containerEl.scrollTo(0, containerEl.scrollHeight);
        } else {
          containerEl.scrollTo(
            0,
            containerEl.scrollHeight - previousScrollHeight + previousScrollTop,
          );
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      isLoading = false;
    }
  };

  const handleScroll = () => {
    if (!containerEl || !selectedChat || !hasMore || isLoading) return;
    if (containerEl.scrollTop <= 100) {
      loadMore(selectedChat, false);
    }
  };

  $effect(() => {
    const chat = selectedChat;
    if (chat) {
      untrack(() => {
        loadMore(chat, true);
      });
    }
  });
</script>

<section class="chat-wallpaper flex h-screen flex-1 flex-col overflow-hidden">
  <header class="flex h-16 shrink-0 items-center bg-primary px-4 text-white shadow-sm">
    <h2 class="truncate text-xl font-medium tracking-tight">{chatName}</h2>
  </header>

  {#if selectedChat}
    <div
      class="flex-1 overflow-y-auto py-2"
      bind:this={containerEl}
      onscroll={handleScroll}
    >
      <ul class="m-0 list-none p-0">
        {#each messageList as item (item._id)}
          <Message isChat={selectedChat.isChat} messageData={item} />
        {/each}
      </ul>
    </div>
  {/if}
</section>
