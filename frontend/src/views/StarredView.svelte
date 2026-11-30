<script lang="ts">
  import { onMount } from 'svelte';
  import { jumpToMessage } from '../state.svelte';
  import { TYPE } from '../consts';
  import type { SearchResultItem } from '../types';

  let items = $state<SearchResultItem[]>([]);
  let hasMore = $state(false);
  let loading = $state(false);
  let offset = 0;

  const load = async (reset = false) => {
    if (reset) {
      offset = 0;
      items = [];
    }
    loading = true;
    try {
      const res = await fetch(`/v1/starred?offset=${offset}&limit=50`);
      const data: { items: SearchResultItem[]; hasMore: boolean } = await res.json();
      items = reset ? data.items : [...items, ...data.items];
      hasMore = data.hasMore;
      offset += data.items.length;
    } catch (err) {
      console.error(err);
    } finally {
      loading = false;
    }
  };

  onMount(() => {
    load(true);
  });
</script>

<section class="flex h-screen flex-1 flex-col bg-wa-sidebar dark:bg-wa-sidebar-dark">
  <header
    class="flex h-14 shrink-0 items-center gap-2 border-b border-black/10 bg-wa-header px-5 dark:border-white/10 dark:bg-wa-header-dark"
  >
    <span class="material-icons text-amber-500">star</span>
    <h1 class="text-base font-semibold text-[#111b21] dark:text-[#e9edef]">Starred Messages</h1>
  </header>

  <div class="flex-1 overflow-y-auto p-5">
    {#if loading && items.length === 0}
      <div class="py-12 text-center text-xs text-black/50 dark:text-white/50">
        Loading starred messages...
      </div>
    {:else if items.length === 0}
      <div class="py-16 text-center text-sm text-black/50 dark:text-white/50">
        No starred messages found in this backup.
      </div>
    {:else}
      <div class="mx-auto max-w-3xl space-y-2.5">
        {#each items as item (item._id)}
          <button
            type="button"
            onclick={() => jumpToMessage({ chatId: item.chat_row_id, messageId: item._id })}
            class="w-full cursor-pointer rounded-xl border border-black/8 bg-black/[0.02] p-3.5 text-left transition-colors hover:bg-black/[0.05] dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.07]"
          >
            <div class="flex items-center justify-between gap-2 text-xs text-black/55 dark:text-white/55">
              <span class="font-medium text-wa-accent dark:text-wa-accent-dark">
                {item.chat_name} · {item.sender_name}
              </span>
              <span>{new Date(item.timestamp).toLocaleString()}</span>
            </div>
            <div class="mt-1.5 flex items-start gap-3">
              {#if item.file_path && (item.message_type === TYPE.IMAGE || item.message_type === TYPE.STICKER)}
                <img
                  src="/files/WhatsApp/{item.file_path}"
                  alt={item.text_data ?? 'Starred media'}
                  loading="lazy"
                  class="h-16 w-16 shrink-0 rounded-lg bg-black/5 object-cover dark:bg-white/5"
                />
              {/if}
              <div class="min-w-0 flex-1 text-sm whitespace-pre-line text-[#111b21] dark:text-[#e9edef]">
                {item.text_data ?? (item.file_path ? (item.message_type === TYPE.IMAGE ? '📷 Photo' : item.message_type === TYPE.VIDEO ? '🎬 Video' : item.message_type === TYPE.AUDIO ? '🎤 Audio' : `📄 ${item.file_path.split('/').pop()}`) : '[Empty]')}
              </div>
            </div>
          </button>
        {/each}
      </div>

      {#if hasMore}
        <div class="py-5 text-center">
          <button
            type="button"
            disabled={loading}
            onclick={() => load(false)}
            class="cursor-pointer rounded-lg bg-black/5 px-4 py-2 text-xs font-medium hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
          >
            {loading ? 'Loading...' : 'Load more'}
          </button>
        </div>
      {/if}
    {/if}
  </div>
</section>
