<script lang="ts">
  import { onMount } from 'svelte';
  import { jumpToMessage } from '../state.svelte';
  import { TYPE } from '../consts';
  import type { SearchResultItem } from '../types';

  const now = new Date();
  let selectedMonth = $state(now.getMonth() + 1);
  let selectedDay = $state(now.getDate());
  let items = $state<SearchResultItem[]>([]);
  let loading = $state(false);

  const loadMemories = async () => {
    loading = true;
    try {
      const res = await fetch(`/v1/on-this-day?month=${selectedMonth}&day=${selectedDay}`);
      const data: { items: SearchResultItem[] } = await res.json();
      items = data.items;
    } catch (err) {
      console.error(err);
    } finally {
      loading = false;
    }
  };

  onMount(() => {
    loadMemories();
  });

  const groupedByYear = $derived.by(() => {
    const map = new Map<number, SearchResultItem[]>();
    for (const item of items) {
      const year = new Date(item.timestamp).getFullYear();
      const list = map.get(year) ?? [];
      list.push(item);
      map.set(year, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  });

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
</script>

<section class="flex h-screen flex-1 flex-col bg-wa-sidebar dark:bg-wa-sidebar-dark">
  <header
    class="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-black/10 bg-wa-header px-5 dark:border-white/10 dark:bg-wa-header-dark"
  >
    <div class="flex items-center gap-2">
      <span class="material-icons text-wa-accent dark:text-wa-accent-dark">history</span>
      <h1 class="text-base font-semibold text-[#111b21] dark:text-[#e9edef]">On This Day</h1>
    </div>

    <div class="flex items-center gap-2 text-xs">
      <select
        bind:value={selectedMonth}
        onchange={loadMemories}
        class="rounded-lg border border-black/15 bg-transparent px-2 py-1 dark:border-white/15 dark:bg-[#202c33]"
      >
        {#each monthNames as m, idx}
          <option value={idx + 1}>{m}</option>
        {/each}
      </select>
      <input
        type="number"
        min="1"
        max="31"
        bind:value={selectedDay}
        onchange={loadMemories}
        class="w-16 rounded-lg border border-black/15 bg-transparent px-2 py-1 dark:border-white/15"
      />
    </div>
  </header>

  <div class="flex-1 overflow-y-auto p-5">
    {#if loading}
      <div class="py-12 text-center text-xs text-black/50 dark:text-white/50">
        Looking back across the years...
      </div>
    {:else if groupedByYear.length === 0}
      <div class="py-16 text-center text-sm text-black/50 dark:text-white/50">
        No messages found on {monthNames[selectedMonth - 1]} {selectedDay}. Try another date!
      </div>
    {:else}
      <div class="mx-auto max-w-3xl space-y-6">
        {#each groupedByYear as [year, yearItems] (year)}
          <div>
            <h2 class="mb-2.5 text-sm font-bold text-wa-accent dark:text-wa-accent-dark">
              {year} · {yearItems.length} memories
            </h2>
            <div class="space-y-2">
              {#each yearItems as item (item._id)}
                <button
                  type="button"
                  onclick={() => jumpToMessage({ chatId: item.chat_row_id, messageId: item._id })}
                  class="flex w-full cursor-pointer items-start gap-3 rounded-xl border border-black/8 bg-black/[0.02] p-3 text-left transition-colors hover:bg-black/[0.05] dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.07]"
                >
                  {#if item.file_path && item.message_type === TYPE.IMAGE}
                    <img
                      src="/files/WhatsApp/{item.file_path}"
                      alt=""
                      class="h-14 w-14 shrink-0 rounded-lg object-cover"
                      loading="lazy"
                    />
                  {/if}
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center justify-between gap-2 text-[11px] text-black/55 dark:text-white/55">
                      <span class="truncate font-medium">{item.chat_name} · {item.sender_name}</span>
                      <span class="shrink-0">
                        {Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(item.timestamp)}
                      </span>
                    </div>
                    <div class="mt-1 line-clamp-3 text-xs text-[#111b21] dark:text-[#e9edef]">
                      {item.text_data ?? (item.file_path ? '📷 Media attachment' : '')}
                    </div>
                  </div>
                </button>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</section>
