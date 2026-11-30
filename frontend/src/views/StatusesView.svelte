<script lang="ts">
  import { onMount } from 'svelte';
  import { openLightbox } from '../state.svelte';
  import { TYPE } from '../consts';
  import type { MediaItem, StatusItem } from '../types';

  let statuses = $state<StatusItem[]>([]);
  let hasMore = $state(false);
  let loading = $state(true);
  let offset = 0;

  const fetchStatuses = async (reset = true) => {
    if (reset) {
      offset = 0;
      loading = true;
    }
    try {
      const res = await fetch(`/v1/statuses?offset=${offset}&limit=60`);
      const data = await res.json();
      statuses = reset ? data.statuses : [...statuses, ...data.statuses];
      hasMore = data.hasMore;
      offset = statuses.length;
    } catch (err) {
      console.error(err);
    } finally {
      loading = false;
    }
  };

  onMount(() => {
    void fetchStatuses(true);
  });

  const formatDate = (ts: number) =>
    Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(ts);

  const argbToHex = (argb: number | null) => {
    if (!argb) return null;
    const hex = ((argb >>> 0) & 0xffffff).toString(16).padStart(6, '0');
    return `#${hex}`;
  };

  const openMedia = (st: StatusItem) => {
    if (!st.file_path) return;
    const item: MediaItem = {
      _id: st._id,
      chat_row_id: st.chat_row_id,
      chat_name: st.sender_name,
      from_me: st.from_me ? 1 : 0,
      sender_name: st.sender_name,
      timestamp: st.timestamp,
      message_type: st.message_type,
      text_data: st.text_data,
      starred: 0,
      file_path: st.file_path,
      width: st.width,
      height: st.height,
      media_name: null,
      mime_type: st.mime_type,
      file_size: null,
    };
    openLightbox([item], 0);
  };
</script>

<div class="flex h-screen flex-1 flex-col overflow-hidden bg-white dark:bg-[#111b21]">
  <header class="shrink-0 border-b border-black/10 px-6 py-4 dark:border-white/10">
    <h1 class="text-lg font-semibold text-[#111b21] dark:text-[#e9edef]">Statuses</h1>
    <p class="text-xs text-black/55 dark:text-white/55">
      Archived WhatsApp Status updates ({statuses.length}{hasMore ? '+' : ''})
    </p>
  </header>

  <div class="flex-1 overflow-y-auto p-6">
    {#if loading}
      <div class="py-12 text-center text-xs text-black/50 dark:text-white/50">Loading statuses...</div>
    {:else if statuses.length === 0}
      <div class="py-12 text-center text-xs text-black/50 dark:text-white/50">No archived statuses found.</div>
    {:else}
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {#each statuses as st (st._id)}
          {@const bgHex = argbToHex(st.background_color)}
          <div class="flex flex-col overflow-hidden rounded-xl border border-black/8 bg-[#f8f9fa] shadow-sm dark:border-white/10 dark:bg-[#182229]">
            {#if st.file_path && st.message_type === TYPE.VIDEO}
              <!-- svelte-ignore a11y_media_has_caption -->
              <video
                class="h-52 w-full bg-black object-cover"
                controls
                preload="metadata"
                src="/files/WhatsApp/{st.file_path}"
              ></video>
            {:else if st.file_path}
              <button
                type="button"
                onclick={() => openMedia(st)}
                class="block h-52 w-full cursor-pointer overflow-hidden border-0 bg-black/5 p-0"
              >
                <img
                  class="h-full w-full object-cover transition-transform hover:scale-105"
                  src="/files/WhatsApp/{st.file_path}"
                  alt={st.text_data ?? 'Status'}
                  loading="lazy"
                />
              </button>
            {:else}
              <div
                class="flex h-52 items-center justify-center p-4 text-center text-sm font-medium text-white"
                style:background-color={bgHex ?? '#008069'}
              >
                <span class="line-clamp-6 whitespace-pre-line">{st.text_data ?? 'Status update'}</span>
              </div>
            {/if}

            <div class="flex flex-1 flex-col justify-between p-3">
              {#if st.file_path && st.text_data}
                <p class="mb-2 line-clamp-2 text-xs text-[#111b21] dark:text-[#e9edef]">{st.text_data}</p>
              {/if}
              <div class="flex items-center justify-between gap-2 text-[11px] text-black/55 dark:text-white/55">
                <span class="truncate font-medium text-[#111b21] dark:text-[#e9edef]">{st.sender_name}</span>
                <span class="shrink-0">{formatDate(st.timestamp)}</span>
              </div>
              {#if st.has_embedded_music}
                <div class="mt-1 inline-flex items-center gap-1 text-[10.5px] text-wa-accent dark:text-wa-accent-dark">
                  <span class="material-icons !text-[13px]">music_note</span>
                  <span>Includes music</span>
                </div>
              {/if}
            </div>
          </div>
        {/each}
      </div>

      {#if hasMore}
        <div class="py-6 text-center">
          <button
            type="button"
            onclick={() => fetchStatuses(false)}
            class="cursor-pointer rounded-full bg-black/6 px-4 py-1.5 text-xs font-medium hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
          >
            Load more statuses
          </button>
        </div>
      {/if}
    {/if}
  </div>
</div>
