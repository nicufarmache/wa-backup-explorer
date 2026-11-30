<script lang="ts">
  import { jumpToMessage, openLightbox } from '../state.svelte';
  import { TYPE } from '../consts';
  import AudioPlayer from './AudioPlayer.svelte';
  import type { MediaItem } from '../types';

  let {
    chatId = null,
    compact = false,
    onClose,
  }: {
    chatId?: number | null;
    compact?: boolean;
    onClose?: () => void;
  } = $props();

  let kind = $state<'visual' | 'file' | 'link' | 'audio'>('visual');
  let items = $state<MediaItem[]>([]);
  let hasMore = $state(false);
  let loading = $state(false);
  let offset = 0;

  const loadMedia = async (reset = true) => {
    if (reset) {
      offset = 0;
      items = [];
    }
    loading = true;
    try {
      const params = new URLSearchParams({ kind, offset: String(offset), limit: '48' });
      if (chatId !== null) params.set('chatId', String(chatId));
      const res = await fetch(`/v1/media?${params.toString()}`);
      const data: { items: MediaItem[]; hasMore: boolean } = await res.json();
      items = reset ? data.items : [...items, ...data.items];
      hasMore = data.hasMore;
      offset += data.items.length;
    } catch (err) {
      console.error(err);
    } finally {
      loading = false;
    }
  };

  $effect(() => {
    void chatId;
    void kind;
    loadMedia(true);
  });

  const extractUrl = (text: string | null): string | null => {
    if (!text) return null;
    const m = text.match(/https?:\/\/[^\s]+/);
    return m ? m[0] : null;
  };
</script>

<div class="flex h-full flex-col bg-wa-sidebar dark:bg-wa-sidebar-dark">
  <!-- Header -->
  <div
    class="flex h-14 shrink-0 items-center justify-between border-b border-black/10 bg-wa-header px-4 dark:border-white/10 dark:bg-wa-header-dark"
  >
    <h2 class="text-sm font-semibold text-[#111b21] dark:text-[#e9edef]">
      {chatId !== null ? 'Chat Media, Links & Files' : 'Global Media Vault'}
    </h2>
    {#if onClose}
      <button
        type="button"
        onclick={onClose}
        class="cursor-pointer rounded-full p-1 text-black/55 hover:bg-black/5 dark:text-white/55 dark:hover:bg-white/10"
        aria-label="Close gallery"
      >
        <span class="material-icons !text-[18px]">close</span>
      </button>
    {/if}
  </div>

  <!-- Tabs -->
  <div class="flex border-b border-black/10 px-2 pt-1 text-xs dark:border-white/10">
    {#each [
      { id: 'visual', label: 'Photos & Videos' },
      { id: 'file', label: 'Files' },
      { id: 'link', label: 'Links' },
      { id: 'audio', label: 'Audio' },
    ] as tab (tab.id)}
      <button
        type="button"
        onclick={() => (kind = tab.id as typeof kind)}
        class="flex-1 cursor-pointer border-b-2 py-2.5 font-medium transition-colors {kind === tab.id
          ? 'border-wa-accent text-wa-accent dark:border-wa-accent-dark dark:text-wa-accent-dark'
          : 'border-transparent text-black/55 hover:text-black/80 dark:text-white/55 dark:hover:text-white'}"
      >
        {tab.label}
      </button>
    {/each}
  </div>

  <!-- Content -->
  <div class="flex-1 overflow-y-auto p-3">
    {#if loading && items.length === 0}
      <div class="py-12 text-center text-xs text-black/50 dark:text-white/50">Loading media...</div>
    {:else if items.length === 0}
      <div class="py-12 text-center text-xs text-black/50 dark:text-white/50">
        No items found in this category.
      </div>
    {:else if kind === 'visual'}
      <div class="grid {compact ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6'} gap-1.5">
        {#each items as item, idx (item._id)}
          <button
            type="button"
            onclick={() => openLightbox(items, idx)}
            class="group relative aspect-square cursor-pointer overflow-hidden rounded-md bg-black/10 p-0 dark:bg-white/5"
            title="{item.chat_name} · {new Date(item.timestamp).toLocaleDateString()}"
          >
            {#if item.message_type === TYPE.VIDEO || item.message_type === TYPE.GIF}
              <video
                class="h-full w-full object-cover"
                muted
                preload="metadata"
                src="/files/WhatsApp/{item.file_path}"
              ></video>
              <span
                class="absolute top-1.5 right-1.5 rounded bg-black/65 px-1 py-0.5 text-[9px] font-semibold text-white"
              >
                {item.message_type === TYPE.GIF ? 'GIF' : 'VIDEO'}
              </span>
            {:else}
              <img
                class="h-full w-full object-cover transition-transform duration-150 group-hover:scale-105"
                src="/files/WhatsApp/{item.file_path}"
                alt={item.text_data ?? 'Photo'}
                loading="lazy"
              />
            {/if}
          </button>
        {/each}
      </div>
    {:else if kind === 'link'}
      <div class="space-y-2">
        {#each items as item (item._id)}
          {@const url = extractUrl(item.text_data)}
          <div class="rounded-lg border border-black/8 p-3 text-xs dark:border-white/10">
            <div class="flex items-center justify-between gap-2 text-[11px] text-black/50 dark:text-white/50">
              <span>{chatId === null ? `${item.chat_name} · ` : ''}{item.sender_name}</span>
              <span>{new Date(item.timestamp).toLocaleDateString()}</span>
            </div>
            {#if url}
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                class="mt-1 block truncate font-medium text-[#027eb5] hover:underline dark:text-[#53bdeb]"
              >
                {url}
              </a>
            {/if}
            <p class="mt-1 line-clamp-2 text-black/75 dark:text-white/75">{item.text_data}</p>
            <button
              type="button"
              onclick={() => jumpToMessage({ chatId: item.chat_row_id, messageId: item._id })}
              class="mt-1.5 cursor-pointer text-[11px] font-medium text-wa-accent hover:underline dark:text-wa-accent-dark"
            >
              Show in chat →
            </button>
          </div>
        {/each}
      </div>
    {:else if kind === 'audio'}
      <div class="space-y-2">
        {#each items as item (item._id)}
          <div class="rounded-lg border border-black/8 p-3 text-xs dark:border-white/10">
            <div class="mb-1.5 flex items-center justify-between text-[11px] text-black/55 dark:text-white/55">
              <span>{chatId === null ? `${item.chat_name} · ` : ''}{item.sender_name}</span>
              <span>{new Date(item.timestamp).toLocaleDateString()}</span>
            </div>
            {#if item.file_path}
              <AudioPlayer src="/files/WhatsApp/{item.file_path}" isVoiceNote={true} />
            {:else}
              <div class="py-1 text-xs italic opacity-55">Audio file unavailable</div>
            {/if}
            <button
              type="button"
              onclick={() => jumpToMessage({ chatId: item.chat_row_id, messageId: item._id })}
              class="mt-1.5 cursor-pointer text-[11px] font-medium text-wa-accent hover:underline dark:text-wa-accent-dark"
            >
              Show in chat →
            </button>
          </div>
        {/each}
      </div>
    {:else}
      <!-- Files -->
      <div class="space-y-2">
        {#each items as item (item._id)}
          <div
            class="flex items-center justify-between gap-3 rounded-lg border border-black/8 p-3 text-xs dark:border-white/10"
          >
            <div class="min-w-0 flex-1">
              <div class="truncate font-medium text-[#111b21] dark:text-[#e9edef]">
                {item.media_name ?? item.file_path?.split('/').pop() ?? 'Document'}
              </div>
              <div class="mt-0.5 text-[11px] text-black/50 dark:text-white/50">
                {chatId === null ? `${item.chat_name} · ` : ''}{item.sender_name} · {new Date(
                  item.timestamp,
                ).toLocaleDateString()}
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onclick={() => jumpToMessage({ chatId: item.chat_row_id, messageId: item._id })}
                class="cursor-pointer rounded px-2 py-1 text-[11px] text-wa-accent hover:bg-black/5 dark:text-wa-accent-dark dark:hover:bg-white/10"
              >
                Chat
              </button>
              {#if item.file_path}
                <a
                  href="/files/WhatsApp/{item.file_path}"
                  target="_blank"
                  rel="noreferrer"
                  class="rounded bg-black/5 px-2.5 py-1 text-[11px] font-medium text-inherit no-underline hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
                >
                  Open
                </a>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    {/if}

    {#if hasMore}
      <div class="py-4 text-center">
        <button
          type="button"
          disabled={loading}
          onclick={() => loadMedia(false)}
          class="cursor-pointer rounded-lg bg-black/5 px-4 py-1.5 text-xs font-medium hover:bg-black/10 disabled:opacity-50 dark:bg-white/10 dark:hover:bg-white/15"
        >
          {loading ? 'Loading...' : 'Load more'}
        </button>
      </div>
    {/if}
  </div>
</div>
