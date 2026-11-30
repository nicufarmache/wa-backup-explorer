<script lang="ts">
  import { jumpToMessage } from '../state.svelte';
  import { TYPE } from '../consts';
  import type { SearchResultItem } from '../types';

  let {
    chatId = null,
    compact = false,
    onClose,
  }: {
    chatId?: number | null;
    compact?: boolean;
    onClose?: () => void;
  } = $props();

  let query = $state('');
  let typeFilter = $state('');
  let fromMe = $state('');
  let starredOnly = $state(false);
  let fromDate = $state('');
  let toDate = $state('');
  let showFilters = $state(false);

  let results = $state<SearchResultItem[]>([]);
  let hasMore = $state(false);
  let loading = $state(false);
  let searched = $state(false);
  let offset = 0;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const hasActiveCriteria = $derived(
    Boolean(query.trim() || typeFilter || fromMe || starredOnly || fromDate || toDate),
  );

  const runSearch = async (reset = true) => {
    if (!hasActiveCriteria) {
      results = [];
      hasMore = false;
      searched = false;
      return;
    }

    if (reset) {
      offset = 0;
      results = [];
    }

    loading = true;
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (chatId !== null) params.set('chatId', String(chatId));
      if (typeFilter) params.set('type', typeFilter);
      if (fromMe) params.set('fromMe', fromMe);
      if (starredOnly) params.set('starred', '1');
      if (fromDate) params.set('fromDate', fromDate);
      if (toDate) params.set('toDate', toDate);
      params.set('offset', String(offset));
      params.set('limit', '40');

      const res = await fetch(`/v1/search?${params.toString()}`);
      const data: { results: SearchResultItem[]; hasMore: boolean } = await res.json();
      results = reset ? data.results : [...results, ...data.results];
      hasMore = data.hasMore;
      offset += data.results.length;
      searched = true;
    } catch (err) {
      console.error(err);
    } finally {
      loading = false;
    }
  };

  const scheduleSearch = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => runSearch(true), 250);
  };

  $effect(() => {
    void chatId;
    void typeFilter;
    void fromMe;
    void starredOnly;
    void fromDate;
    void toDate;
    if (hasActiveCriteria) {
      scheduleSearch();
    } else {
      results = [];
      searched = false;
    }
  });

  const typeBadge = (t: number) => {
    switch (t) {
      case TYPE.IMAGE:
        return '📷 Photo';
      case TYPE.VIDEO:
        return '🎬 Video';
      case TYPE.AUDIO:
        return '🎤 Audio';
      case TYPE.GIF:
        return 'GIF';
      case TYPE.FILE:
        return '📄 File';
      case TYPE.STICKER:
        return 'Sticker';
      default:
        return '';
    }
  };
</script>

<div class="flex h-full flex-col bg-wa-sidebar dark:bg-wa-sidebar-dark">
  <!-- Header -->
  <div
    class="flex h-14 shrink-0 items-center justify-between border-b border-black/10 bg-wa-header px-4 dark:border-white/10 dark:bg-wa-header-dark"
  >
    <h2 class="text-sm font-semibold text-[#111b21] dark:text-[#e9edef]">
      {chatId !== null ? 'Search in Chat' : 'Global Archive Search'}
    </h2>
    {#if onClose}
      <button
        type="button"
        onclick={onClose}
        class="cursor-pointer rounded-full p-1 text-black/55 hover:bg-black/5 dark:text-white/55 dark:hover:bg-white/10"
        aria-label="Close search"
      >
        <span class="material-icons !text-[18px]">close</span>
      </button>
    {/if}
  </div>

  <!-- Search Controls -->
  <div class="space-y-2.5 border-b border-black/10 p-3 dark:border-white/10">
    <div class="flex items-center gap-2 rounded-lg bg-[#f0f2f5] px-3 py-2 dark:bg-[#202c33]">
      <span class="material-icons !text-[18px] text-black/45 dark:text-white/45">search</span>
      <input
        type="text"
        bind:value={query}
        oninput={scheduleSearch}
        placeholder={chatId !== null ? 'Search messages in this chat...' : 'Search across all chats...'}
        class="w-full bg-transparent text-xs text-[#111b21] outline-none placeholder:text-black/45 dark:text-[#e9edef] dark:placeholder:text-white/45"
      />
      {#if query}
        <button
          type="button"
          onclick={() => {
            query = '';
            scheduleSearch();
          }}
          class="cursor-pointer text-black/45 hover:text-black/80 dark:text-white/45 dark:hover:text-white"
        >
          <span class="material-icons !text-[16px]">close</span>
        </button>
      {/if}
    </div>

    <!-- Quick Filter Chips -->
    <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
      {#each [
        { id: '', label: 'All' },
        { id: 'image', label: 'Photos' },
        { id: 'video', label: 'Videos' },
        { id: 'audio', label: 'Audio' },
        { id: 'file', label: 'Files' },
        { id: 'link', label: 'Links' },
      ] as chip (chip.id)}
        <button
          type="button"
          onclick={() => (typeFilter = chip.id)}
          class="cursor-pointer rounded-full px-2.5 py-0.5 font-medium transition-colors {typeFilter ===
          chip.id
            ? 'bg-wa-accent/15 text-wa-accent dark:bg-wa-accent-dark/20 dark:text-wa-accent-dark'
            : 'bg-[#f0f2f5] text-black/60 hover:bg-black/8 dark:bg-[#202c33] dark:text-white/60 dark:hover:bg-white/10'}"
        >
          {chip.label}
        </button>
      {/each}

      <button
        type="button"
        onclick={() => (starredOnly = !starredOnly)}
        class="cursor-pointer rounded-full px-2.5 py-0.5 font-medium transition-colors {starredOnly
          ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
          : 'bg-[#f0f2f5] text-black/60 hover:bg-black/8 dark:bg-[#202c33] dark:text-white/60 dark:hover:bg-white/10'}"
      >
        ★ Starred
      </button>

      <button
        type="button"
        onclick={() => (showFilters = !showFilters)}
        class="ml-auto inline-flex cursor-pointer items-center gap-0.5 rounded-full px-2 py-0.5 text-black/55 hover:bg-black/5 dark:text-white/55 dark:hover:bg-white/10"
      >
        <span class="material-icons !text-[14px]">tune</span>
        <span>Date / Sender</span>
      </button>
    </div>

    {#if showFilters}
      <div class="grid {compact ? 'grid-cols-1' : 'grid-cols-3'} gap-2 pt-1 text-[11px]">
        <label class="block">
          <span class="mb-0.5 block text-black/55 dark:text-white/55">From date</span>
          <input
            type="date"
            bind:value={fromDate}
            class="w-full rounded border border-black/15 bg-transparent px-2 py-1 dark:border-white/15"
          />
        </label>
        <label class="block">
          <span class="mb-0.5 block text-black/55 dark:text-white/55">To date</span>
          <input
            type="date"
            bind:value={toDate}
            class="w-full rounded border border-black/15 bg-transparent px-2 py-1 dark:border-white/15"
          />
        </label>
        <label class="block">
          <span class="mb-0.5 block text-black/55 dark:text-white/55">Direction</span>
          <select
            bind:value={fromMe}
            class="w-full rounded border border-black/15 bg-transparent px-2 py-1 dark:border-white/15 dark:bg-[#202c33]"
          >
            <option value="">Anyone</option>
            <option value="1">Sent by me</option>
            <option value="0">Received</option>
          </select>
        </label>
      </div>
    {/if}
  </div>

  <!-- Results -->
  <div class="flex-1 overflow-y-auto p-2">
    {#if loading && results.length === 0}
      <div class="py-10 text-center text-xs text-black/50 dark:text-white/50">Searching...</div>
    {:else if !searched}
      <div class="px-4 py-12 text-center text-xs text-black/45 dark:text-white/45">
        Type a keyword or pick a filter (Photos, Links, Starred, Date range) to search.
      </div>
    {:else if results.length === 0}
      <div class="py-10 text-center text-xs text-black/50 dark:text-white/50">
        No matching messages found.
      </div>
    {:else}
      <div class="space-y-1.5">
        {#each results as item (item._id)}
          <button
            type="button"
            onclick={() =>
              jumpToMessage({
                chatId: item.chat_row_id,
                messageId: item._id,
                highlightQuery: query.trim(),
              })}
            class="w-full cursor-pointer rounded-lg border border-black/6 bg-black/[0.02] p-2.5 text-left transition-colors hover:bg-black/[0.06] dark:border-white/6 dark:bg-white/[0.03] dark:hover:bg-white/[0.08]"
          >
            <div class="flex items-center justify-between gap-2 text-[11px] text-black/55 dark:text-white/55">
              <span class="truncate font-medium text-wa-accent dark:text-wa-accent-dark">
                {#if chatId === null}
                  {item.chat_name} ·
                {/if}
                {item.sender_name}
              </span>
              <span class="shrink-0">{new Date(item.timestamp).toLocaleDateString()}</span>
            </div>
            <div class="mt-1 line-clamp-2 text-xs text-[#111b21] dark:text-[#e9edef]">
              {#if typeBadge(item.message_type)}
                <span class="mr-1 rounded bg-black/8 px-1.5 py-0.5 text-[10px] dark:bg-white/10">
                  {typeBadge(item.message_type)}
                </span>
              {/if}
              {item.text_data ?? item.media_name ?? ''}
            </div>
          </button>
        {/each}
      </div>

      {#if hasMore}
        <div class="py-3 text-center">
          <button
            type="button"
            disabled={loading}
            onclick={() => runSearch(false)}
            class="cursor-pointer rounded-lg bg-black/5 px-4 py-1.5 text-xs font-medium hover:bg-black/10 disabled:opacity-50 dark:bg-white/10 dark:hover:bg-white/15"
          >
            {loading ? 'Loading...' : 'Load more results'}
          </button>
        </div>
      {/if}
    {/if}
  </div>
</div>
