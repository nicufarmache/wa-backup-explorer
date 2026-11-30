<script lang="ts">
  import { appState, selectChat } from '../state.svelte';
  import { formatCount } from '../utils/messages';

  let filterText = $state('');
  let filterTab = $state<'all' | 'groups' | 'direct' | 'archived'>('all');
  let sortBy = $state<'recent' | 'count'>('recent');

  const filteredChats = $derived.by(() => {
    const q = filterText.trim().toLowerCase();
    const list = appState.chats.filter((chat) => {
      if (filterTab === 'groups' && !chat.isChat) return false;
      if (filterTab === 'direct' && chat.isChat) return false;
      if (filterTab === 'archived' && !chat.archived) return false;
      if (q && !chat.name.toLowerCase().includes(q) && !chat.lastMessagePreview.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (sortBy === 'count') {
      return [...list].sort((a, b) => b.messageCount - a.messageCount);
    }
    return list;
  });
</script>

<aside
  class="flex h-screen w-[300px] shrink-0 flex-col border-r border-black/10 bg-wa-sidebar dark:border-white/10 dark:bg-wa-sidebar-dark"
>
  <!-- Sidebar Header -->
  <div class="flex h-14 shrink-0 items-center justify-between px-4">
    <h1 class="text-lg font-semibold tracking-tight text-[#111b21] dark:text-[#e9edef]">Chats</h1>
    <div class="flex items-center gap-1">
      <button
        type="button"
        onclick={() => (sortBy = sortBy === 'recent' ? 'count' : 'recent')}
        title={sortBy === 'recent' ? 'Sorted by recent — click to sort by message count' : 'Sorted by message count — click to sort by recent'}
        class="flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-black/60 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/10"
      >
        <span class="material-icons !text-[15px]">sort</span>
        <span>{sortBy === 'recent' ? 'Recent' : 'Most msgs'}</span>
      </button>
    </div>
  </div>

  <!-- Search + Filter Chips -->
  <div class="space-y-2 border-b border-black/8 px-3 pb-2.5 dark:border-white/10">
    <div class="flex items-center gap-2 rounded-lg bg-[#f0f2f5] px-2.5 py-1.5 dark:bg-[#202c33]">
      <span class="material-icons !text-[18px] text-black/45 dark:text-white/45">search</span>
      <input
        type="text"
        bind:value={filterText}
        placeholder="Filter chats..."
        class="w-full bg-transparent text-xs text-[#111b21] outline-none placeholder:text-black/45 dark:text-[#e9edef] dark:placeholder:text-white/45"
      />
      {#if filterText}
        <button
          type="button"
          onclick={() => (filterText = '')}
          class="cursor-pointer text-black/45 hover:text-black/80 dark:text-white/45 dark:hover:text-white"
          aria-label="Clear filter"
        >
          <span class="material-icons !text-[16px]">close</span>
        </button>
      {/if}
    </div>

    <div class="flex gap-1.5 text-[11px]">
      {#each [
        { id: 'all', label: 'All' },
        { id: 'groups', label: 'Groups' },
        { id: 'direct', label: 'Direct' },
        { id: 'archived', label: 'Archived' },
      ] as tab (tab.id)}
        <button
          type="button"
          onclick={() => (filterTab = tab.id as typeof filterTab)}
          class="cursor-pointer rounded-full px-2.5 py-0.5 font-medium transition-colors {filterTab ===
          tab.id
            ? 'bg-wa-accent/15 text-wa-accent dark:bg-wa-accent-dark/20 dark:text-wa-accent-dark'
            : 'bg-[#f0f2f5] text-black/60 hover:bg-black/8 dark:bg-[#202c33] dark:text-white/60 dark:hover:bg-white/10'}"
        >
          {tab.label}
        </button>
      {/each}
    </div>
  </div>

  <!-- Chat List -->
  <div class="flex-1 overflow-y-auto">
    {#if filteredChats.length === 0}
      <div class="px-4 py-8 text-center text-xs text-black/50 dark:text-white/50">
        No chats match your filter.
      </div>
    {:else}
      <ul class="m-0 list-none p-0">
        {#each filteredChats as item (item.id)}
          {@const isSelected = appState.selectedChatId === item.id}
          <li>
            <button
              type="button"
              onclick={() => selectChat(item.id)}
              class="flex w-full cursor-pointer items-center gap-3 border-b border-black/5 px-3 py-2.5 text-left transition-colors dark:border-white/5 {isSelected
                ? 'bg-[#f0f2f5] dark:bg-[#2a3942]'
                : 'hover:bg-[#f5f6f6] dark:hover:bg-[#202c33]'}"
            >
              <span
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                style:background-color={item.color}
              >
                {item.initials}
              </span>
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="flex items-center justify-between gap-2">
                  <span class="truncate text-[13.5px] font-medium text-[#111b21] dark:text-[#e9edef]">
                    {item.name}
                  </span>
                  <span class="shrink-0 text-[10.5px] text-black/50 dark:text-white/50">
                    {item.lastMessageTime}
                  </span>
                </span>
                <span class="mt-0.5 flex items-center justify-between gap-2">
                  <span class="truncate text-xs text-black/55 dark:text-white/55">
                    {item.lastMessagePreview || 'No messages'}
                  </span>
                  {#if item.messageCount > 0}
                    <span
                      class="shrink-0 rounded-full bg-black/5 px-1.5 py-0.5 text-[10px] font-medium text-black/55 dark:bg-white/10 dark:text-white/55"
                    >
                      {formatCount(item.messageCount)}
                    </span>
                  {/if}
                </span>
              </span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</aside>
