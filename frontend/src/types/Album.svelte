<script lang="ts">
  import Time from '../components/Time.svelte';
  import { openLightbox } from '../state.svelte';
  import { TYPE } from '../consts';
  import type { MediaItem, MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const items = $derived(messageData.album?.items ?? []);
  const visible = $derived(items.slice(0, 4));
  const extraCount = $derived(Math.max(0, items.length - 4));

  const openAt = (idx: number) => {
    const mediaItems: MediaItem[] = items
      .filter((it) => it.file_path)
      .map((it) => ({
        _id: it._id,
        chat_row_id: messageData.chat_row_id,
        chat_name: '',
        from_me: messageData.from_me,
        sender_name: messageData.isSent ? 'Me' : (messageData.name ?? ''),
        timestamp: messageData.timestamp,
        message_type: it.message_type,
        text_data: it.text_data ?? it.media_caption,
        starred: messageData.starred,
        file_path: it.file_path,
        width: it.width,
        height: it.height,
        media_name: null,
        mime_type: it.mime_type,
        file_size: null,
      }));
    if (mediaItems.length > 0) {
      openLightbox(mediaItems, Math.min(idx, mediaItems.length - 1));
    }
  };
</script>

<div class="relative w-[300px] max-w-full p-1">
  {#if visible.length > 0}
    <div class="grid grid-cols-2 gap-1 overflow-hidden rounded">
      {#each visible as item, idx (item._id)}
        <button
          type="button"
          onclick={() => openAt(idx)}
          class="relative aspect-square w-full cursor-pointer overflow-hidden border-0 bg-black/10 p-0 dark:bg-white/10"
        >
          {#if item.file_path && item.message_type === TYPE.VIDEO}
            <video
              class="h-full w-full object-cover"
              src="/files/WhatsApp/{item.file_path}"
              muted
              preload="metadata"
            ></video>
            <span class="material-icons absolute top-1.5 left-1.5 rounded-full bg-black/55 p-0.5 !text-[16px] text-white">
              play_arrow
            </span>
          {:else if item.file_path}
            <img
              class="h-full w-full object-cover transition-opacity hover:opacity-90"
              src="/files/WhatsApp/{item.file_path}"
              alt={item.media_caption ?? 'Album photo'}
              loading="lazy"
            />
          {:else}
            <div class="flex h-full w-full items-center justify-center text-xs opacity-50">
              <span class="material-icons">image_not_supported</span>
            </div>
          {/if}

          {#if idx === 3 && extraCount > 0}
            <div
              class="absolute inset-0 flex items-center justify-center bg-black/55 text-lg font-semibold text-white"
            >
              +{extraCount}
            </div>
          {/if}
        </button>
      {/each}
    </div>
  {:else}
    <div class="px-2 py-2 text-xs italic opacity-60">
      Album ({messageData.album?.image_count ?? 0} photos, {messageData.album?.video_count ?? 0} videos)
    </div>
  {/if}

  <div class="mt-1 flow-root px-1">
    <Time {messageData} />
  </div>
</div>
