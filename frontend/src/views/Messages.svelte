<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { processMessages } from '../utils/messages';
  import { appState, jumpToMessage } from '../state.svelte';
  import Message from '../components/Message.svelte';
  import TimelineScrubber from '../components/TimelineScrubber.svelte';
  import CalendarPopover from '../components/CalendarPopover.svelte';
  import ExportModal from '../components/ExportModal.svelte';
  import SearchPanel from '../components/SearchPanel.svelte';
  import MediaGallery from '../components/MediaGallery.svelte';
  import ChatInfoDrawer from '../components/ChatInfoDrawer.svelte';
  import type {
    ApiMessage,
    ChatInfoResponse,
    ChatTimeline,
    MessageData,
    TimelineMonth,
  } from '../types';

  const selectedChat = $derived(
    appState.chats.find((c) => c.id === appState.selectedChatId) ?? null,
  );

  let rawMessages = $state<ApiMessage[]>([]);
  const messageList = $derived<MessageData[]>(
    processMessages(rawMessages, appState.contacts ?? [], false),
  );

  let timeline = $state<ChatTimeline | null>(null);
  let chatInfo = $state<ChatInfoResponse | null>(null);
  let chatInfoLoading = $state(false);
  let hasOlder = $state(false);
  let hasNewer = $state(false);
  let loading = $state(false);
  let loadingMore = $state(false);
  let containerEl = $state<HTMLDivElement | null>(null);

  let rightDrawer = $state<'none' | 'search' | 'media' | 'info'>('none');
  let showCalendar = $state(false);
  let showExport = $state(false);
  let activeMonth = $state<string | null>(null);

  let activeChatIdLoaded: number | null = null;
  let lastHandledJumpNonce = 0;

  const updateActiveMonthFromMessages = (msgs: ApiMessage[]) => {
    if (msgs.length === 0) return;
    const mid = msgs[Math.floor(msgs.length / 2)];
    if (!mid?.timestamp) return;
    const d = new Date(mid.timestamp);
    activeMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };

  const scrollToTargetId = async (targetId: number | null) => {
    await tick();
    if (!targetId) return;
    const el = document.getElementById(`msg-${targetId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'instant', block: 'center' });
      el.classList.remove('bubble-animate');
      void el.offsetWidth;
      el.classList.add('bubble-animate');
    }
  };

  const fetchTimeline = async (chatId: number) => {
    try {
      const res = await fetch(`/v1/chats/${chatId}/timeline`);
      const data: ChatTimeline = await res.json();
      if (appState.selectedChatId === chatId) {
        timeline = data;
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchChatInfo = async (chatId: number) => {
    chatInfoLoading = true;
    try {
      const res = await fetch(`/v1/chats/${chatId}/info`);
      const data: ChatInfoResponse = await res.json();
      if (appState.selectedChatId === chatId) {
        chatInfo = data;
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (appState.selectedChatId === chatId) {
        chatInfoLoading = false;
      }
    }
  };

  const loadMessages = async (
    chatId: number,
    queryParams: Record<string, string>,
    mode: 'replace-bottom' | 'replace-target' | 'prepend' | 'append',
  ) => {
    if (mode === 'prepend' || mode === 'append') {
      if (loadingMore) return;
      loadingMore = true;
    } else {
      loading = true;
    }

    const prevScrollHeight = containerEl?.scrollHeight ?? 0;
    const prevScrollTop = containerEl?.scrollTop ?? 0;

    try {
      const params = new URLSearchParams(queryParams);
      const res = await fetch(`/v1/chats/${chatId}/messages?${params.toString()}`);
      const data: {
        messages: ApiMessage[];
        hasOlder: boolean;
        hasNewer: boolean;
        targetId: number | null;
      } = await res.json();

      if (appState.selectedChatId !== chatId) return;

      if (mode === 'prepend') {
        const existingIds = new Set(rawMessages.map((m) => m._id));
        const fresh = data.messages.filter((m) => !existingIds.has(m._id));
        rawMessages = [...fresh, ...rawMessages];
        hasOlder = data.hasOlder;
        updateActiveMonthFromMessages(rawMessages);
        await tick();
        if (containerEl) {
          containerEl.scrollTop = containerEl.scrollHeight - prevScrollHeight + prevScrollTop;
        }
      } else if (mode === 'append') {
        const existingIds = new Set(rawMessages.map((m) => m._id));
        const fresh = data.messages.filter((m) => !existingIds.has(m._id));
        rawMessages = [...rawMessages, ...fresh];
        hasNewer = data.hasNewer;
        updateActiveMonthFromMessages(rawMessages);
      } else {
        rawMessages = data.messages;
        hasOlder = data.hasOlder;
        hasNewer = data.hasNewer;
        updateActiveMonthFromMessages(rawMessages);

        if (mode === 'replace-bottom') {
          await tick();
          if (containerEl) {
            containerEl.scrollTop = containerEl.scrollHeight;
          }
        } else {
          await scrollToTargetId(data.targetId);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      loading = false;
      loadingMore = false;
    }
  };

  // Watch selected chat & jumpTarget
  $effect(() => {
    const chat = selectedChat;
    const jump = appState.jumpTarget;

    if (!chat) return;

    untrack(() => {
      if (activeChatIdLoaded !== chat.id) {
        activeChatIdLoaded = chat.id;
        timeline = null;
        chatInfo = null;
        fetchTimeline(chat.id);
        fetchChatInfo(chat.id);
      }

      if (jump && jump.chatId === chat.id && jump.nonce !== lastHandledJumpNonce) {
        lastHandledJumpNonce = jump.nonce;
        const params: Record<string, string> = { limit: '80' };
        if (jump.messageId) params.around = String(jump.messageId);
        else if (jump.keyId) params.aroundKeyId = jump.keyId;
        else if (jump.timestamp) params.aroundTimestamp = String(jump.timestamp);
        else if (jump.first) params.first = 'true';
        loadMessages(chat.id, params, 'replace-target');
      } else if (rawMessages.length === 0 || rawMessages[0]?.chat_row_id !== chat.id) {
        loadMessages(chat.id, { limit: '80' }, 'replace-bottom');
      }
    });
  });

  const handleScroll = () => {
    if (!containerEl || !selectedChat || loading || loadingMore || rawMessages.length === 0) return;

    // Load older messages near top
    if (containerEl.scrollTop <= 140 && hasOlder) {
      const oldestId = rawMessages[0]._id;
      loadMessages(selectedChat.id, { before: String(oldestId), limit: '80' }, 'prepend');
    }

    // Load newer messages near bottom (when viewing history)
    const distFromBottom =
      containerEl.scrollHeight - containerEl.scrollTop - containerEl.clientHeight;
    if (distFromBottom <= 140 && hasNewer) {
      const newestId = rawMessages[rawMessages.length - 1]._id;
      loadMessages(selectedChat.id, { after: String(newestId), limit: '80' }, 'append');
    }
  };

  const handleJumpMonth = (month: TimelineMonth) => {
    if (!selectedChat) return;
    activeMonth = month.month;
    jumpToMessage({
      chatId: selectedChat.id,
      timestamp: month.first_timestamp,
    });
  };

  const handleJumpDate = (isoDate: string) => {
    if (!selectedChat) return;
    const ts = Date.parse(`${isoDate}T00:00:00`);
    if (Number.isFinite(ts)) {
      jumpToMessage({ chatId: selectedChat.id, timestamp: ts });
    }
  };

  const handleJumpFirst = () => {
    if (!selectedChat) return;
    jumpToMessage({ chatId: selectedChat.id, first: true });
  };

  const handleJumpLatest = () => {
    if (!selectedChat) return;
    appState.jumpTarget = null;
    appState.highlightQuery = '';
    loadMessages(selectedChat.id, { limit: '80' }, 'replace-bottom');
  };

  const handleWindowKeydown = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f' && appState.activeNav === 'chats' && selectedChat) {
      e.preventDefault();
      rightDrawer = rightDrawer === 'search' ? 'none' : 'search';
    } else if (e.key === 'Escape') {
      if (showCalendar) showCalendar = false;
      else if (showExport) showExport = false;
      else if (rightDrawer !== 'none') rightDrawer = 'none';
    }
  };

  const dateSpanLabel = $derived.by(() => {
    if (!timeline?.firstTimestamp || !timeline?.lastTimestamp) return '';
    const y1 = new Date(timeline.firstTimestamp).getFullYear();
    const y2 = new Date(timeline.lastTimestamp).getFullYear();
    return y1 === y2 ? `${y1}` : `${y1}–${y2}`;
  });
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<section class="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
  {#if selectedChat}
    <!-- Chat Header -->
    <header
      class="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-black/10 bg-wa-header px-4 dark:border-white/10 dark:bg-wa-header-dark"
    >
      <div class="flex min-w-0 items-center gap-3">
        <span
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
          style:background-color={selectedChat.color}
        >
          {selectedChat.initials}
        </span>
        <div class="min-w-0">
          <h2 class="truncate text-sm font-semibold text-[#111b21] dark:text-[#e9edef]">
            {selectedChat.name}
          </h2>
          <div class="truncate text-[11px] text-black/55 dark:text-white/55">
            {selectedChat.messageCount.toLocaleString()} messages
            {#if dateSpanLabel}
              · {dateSpanLabel}
            {/if}
          </div>
        </div>
      </div>

      <!-- Archive Action Toolbar -->
      <div class="flex shrink-0 items-center gap-1 text-xs">
        <button
          type="button"
          onclick={handleJumpFirst}
          title="Jump to first message"
          aria-label="Jump to first message"
          class="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-black/65 hover:bg-black/6 dark:text-white/70 dark:hover:bg-white/10"
        >
          <span class="material-icons !text-[18px]" aria-hidden="true">first_page</span>
          <span class="hidden xl:inline">First</span>
        </button>

        <button
          type="button"
          onclick={() => (showCalendar = true)}
          title="Jump to date (Calendar)"
          aria-label="Jump to date"
          class="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-black/65 hover:bg-black/6 dark:text-white/70 dark:hover:bg-white/10"
        >
          <span class="material-icons !text-[18px]" aria-hidden="true">calendar_month</span>
          <span class="hidden lg:inline">Date</span>
        </button>

        <button
          type="button"
          onclick={() => (rightDrawer = rightDrawer === 'media' ? 'none' : 'media')}
          title="Chat Media, Links & Files"
          aria-label="Chat Media, Links and Files"
          class="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 transition-colors {rightDrawer ===
          'media'
            ? 'bg-wa-accent/15 text-wa-accent dark:bg-wa-accent-dark/20 dark:text-wa-accent-dark'
            : 'text-black/65 hover:bg-black/6 dark:text-white/70 dark:hover:bg-white/10'}"
        >
          <span class="material-icons !text-[18px]" aria-hidden="true">photo_library</span>
          <span class="hidden lg:inline">Media</span>
        </button>

        <button
          type="button"
          onclick={() => (rightDrawer = rightDrawer === 'search' ? 'none' : 'search')}
          title="Search in chat (⌘F)"
          aria-label="Search in chat"
          class="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 transition-colors {rightDrawer ===
          'search'
            ? 'bg-wa-accent/15 text-wa-accent dark:bg-wa-accent-dark/20 dark:text-wa-accent-dark'
            : 'text-black/65 hover:bg-black/6 dark:text-white/70 dark:hover:bg-white/10'}"
        >
          <span class="material-icons !text-[18px]" aria-hidden="true">search</span>
          <span class="hidden lg:inline">Search</span>
        </button>

        <button
          type="button"
          onclick={() => (rightDrawer = rightDrawer === 'info' ? 'none' : 'info')}
          title={selectedChat.isChat ? 'Group Info & Participants' : 'Chat Info'}
          aria-label={selectedChat.isChat ? 'Group Info and Participants' : 'Chat Info'}
          class="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 transition-colors {rightDrawer ===
          'info'
            ? 'bg-wa-accent/15 text-wa-accent dark:bg-wa-accent-dark/20 dark:text-wa-accent-dark'
            : 'text-black/65 hover:bg-black/6 dark:text-white/70 dark:hover:bg-white/10'}"
        >
          <span class="material-icons !text-[18px]" aria-hidden="true">info_outline</span>
          <span class="hidden xl:inline">Info</span>
        </button>

        <button
          type="button"
          onclick={() => (showExport = true)}
          title="Export chat archive"
          aria-label="Export chat archive"
          class="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-black/65 hover:bg-black/6 dark:text-white/70 dark:hover:bg-white/10"
        >
          <span class="material-icons !text-[18px]" aria-hidden="true">download</span>
        </button>
      </div>
    </header>

    <!-- Main Chat Area + Timeline Scrubber + Optional Right Drawer -->
    <div class="relative flex min-h-0 flex-1 overflow-hidden">
      <div class="chat-wallpaper relative flex min-w-0 flex-1 flex-col">
        {#if chatInfo && chatInfo.pinnedMessages.length > 0}
          {@const latestPinned = chatInfo.pinnedMessages[0]}
          <button
            type="button"
            onclick={() => jumpToMessage({ chatId: selectedChat.id, messageId: latestPinned._id })}
            class="flex w-full cursor-pointer items-center gap-2 border-b border-black/8 bg-white/90 px-4 py-1.5 text-left text-xs text-[#111b21] hover:bg-white dark:border-white/10 dark:bg-[#182229]/95 dark:text-[#e9edef]"
          >
            <span class="material-icons !text-[15px] text-wa-accent dark:text-wa-accent-dark">push_pin</span>
            <span class="truncate flex-1">
              <b>{latestPinned.sender_name}:</b> {latestPinned.text_data || 'Pinned message'}
            </span>
            {#if chatInfo.pinnedMessages.length > 1}
              <span class="shrink-0 text-[10.5px] opacity-60">+{chatInfo.pinnedMessages.length - 1} more</span>
            {/if}
          </button>
        {/if}

        {#if appState.highlightQuery}
          <div
            class="flex items-center justify-between bg-wa-accent/12 px-4 py-1.5 text-xs text-wa-accent dark:bg-wa-accent-dark/15 dark:text-wa-accent-dark"
          >
            <span>Highlighting matches for <b>"{appState.highlightQuery}"</b></span>
            <button
              type="button"
              onclick={() => (appState.highlightQuery = '')}
              class="cursor-pointer font-medium hover:underline"
            >
              Clear highlight
            </button>
          </div>
        {/if}

        <div
          class="flex-1 overflow-y-auto py-3"
          bind:this={containerEl}
          onscroll={handleScroll}
        >
          {#if loading}
            <div class="py-12 text-center text-xs text-black/55 dark:text-white/55">
              Loading conversation...
            </div>
          {:else}
            {#if hasOlder}
              <div class="py-2 text-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onclick={() => {
                    if (rawMessages.length > 0 && selectedChat) {
                      loadMessages(
                        selectedChat.id,
                        { before: String(rawMessages[0]._id), limit: '80' },
                        'prepend',
                      );
                    }
                  }}
                  class="cursor-pointer rounded-full bg-white/80 px-3 py-1 text-[11px] text-black/65 shadow-sm hover:bg-white dark:bg-[#182229]/90 dark:text-white/70 dark:hover:bg-[#202c33]"
                >
                  {loadingMore ? 'Loading older...' : 'Load older messages'}
                </button>
              </div>
            {/if}

            <ul class="m-0 list-none p-0">
              {#each messageList as item (item._id)}
                <Message isChat={selectedChat.isChat} messageData={item} />
              {/each}
            </ul>

            {#if hasNewer}
              <div class="py-3 text-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onclick={() => {
                    if (rawMessages.length > 0 && selectedChat) {
                      loadMessages(
                        selectedChat.id,
                        { after: String(rawMessages[rawMessages.length - 1]._id), limit: '80' },
                        'append',
                      );
                    }
                  }}
                  class="cursor-pointer rounded-full bg-white/80 px-3 py-1 text-[11px] text-black/65 shadow-sm hover:bg-white dark:bg-[#182229]/90 dark:text-white/70 dark:hover:bg-[#202c33]"
                >
                  {loadingMore ? 'Loading newer...' : 'Load newer messages'}
                </button>
              </div>
            {/if}
          {/if}
        </div>

        <!-- Floating Jump to Latest button when viewing older history -->
        {#if hasNewer}
          <button
            type="button"
            onclick={handleJumpLatest}
            class="absolute right-4 bottom-4 z-20 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-wa-accent px-3.5 py-2 text-xs font-medium text-white shadow-lg transition-transform hover:scale-105 dark:bg-wa-accent-dark dark:text-[#111b21]"
          >
            <span class="material-icons !text-[16px]">keyboard_double_arrow_down</span>
            <span>Jump to latest</span>
          </button>
        {/if}
      </div>

      <!-- Design B: Year/Month Timeline Scrubber -->
      {#if timeline && rightDrawer === 'none'}
        <TimelineScrubber
          months={timeline.months}
          {activeMonth}
          onJumpMonth={handleJumpMonth}
        />
      {/if}

      <!-- Collapsible Right Drawer (In-Chat Search or Media) -->
      {#if rightDrawer !== 'none'}
        <div
          class="h-full w-[340px] shrink-0 border-l border-black/10 dark:border-white/10"
        >
          {#if rightDrawer === 'search'}
            <SearchPanel
              chatId={selectedChat.id}
              compact={true}
              onClose={() => (rightDrawer = 'none')}
            />
          {:else if rightDrawer === 'media'}
            <MediaGallery
              chatId={selectedChat.id}
              compact={true}
              onClose={() => (rightDrawer = 'none')}
            />
          {:else if rightDrawer === 'info'}
            <ChatInfoDrawer
              chat={selectedChat}
              info={chatInfo}
              loading={chatInfoLoading}
              onClose={() => (rightDrawer = 'none')}
            />
          {/if}
        </div>
      {/if}
    </div>

    {#if showCalendar}
      <CalendarPopover
        activeDays={timeline?.days ?? []}
        onSelectDate={handleJumpDate}
        onClose={() => (showCalendar = false)}
      />
    {/if}

    {#if showExport}
      <ExportModal
        chatId={selectedChat.id}
        chatName={selectedChat.name}
        onClose={() => (showExport = false)}
      />
    {/if}
  {:else}
    <div class="chat-wallpaper flex flex-1 flex-col items-center justify-center p-8 text-center">
      <div
        class="max-w-sm rounded-2xl bg-white/90 p-6 shadow-sm dark:bg-[#182229]/95"
      >
        <div class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-wa-accent/15 text-wa-accent dark:bg-wa-accent-dark/20 dark:text-wa-accent-dark">
          <span class="material-icons">forum</span>
        </div>
        <h2 class="text-base font-semibold text-[#111b21] dark:text-[#e9edef]">
          WhatsApp Backup Explorer
        </h2>
        <p class="mt-1.5 text-xs leading-relaxed text-black/60 dark:text-white/60">
          Select a conversation on the left, press <kbd class="rounded border px-1 py-0.5 font-mono text-[10px]">⌘K</kbd> to search your entire archive, or browse photos in the Media Vault.
        </p>
      </div>
    </div>
  {/if}
</section>
