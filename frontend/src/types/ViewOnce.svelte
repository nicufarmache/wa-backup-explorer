<script lang="ts">
  import Time from '../components/Time.svelte';
  import { TYPE } from '../consts';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const label = $derived(
    messageData.message_type === TYPE.VIEW_ONCE_VIDEO
      ? 'View-once video'
      : messageData.message_type === TYPE.VIEW_ONCE_AUDIO
        ? 'View-once voice message'
        : 'View-once photo',
  );
  const icon = $derived(
    messageData.message_type === TYPE.VIEW_ONCE_VIDEO
      ? 'videocam'
      : messageData.message_type === TYPE.VIEW_ONCE_AUDIO
        ? 'mic'
        : 'photo_camera',
  );
  const isOpened = $derived(messageData.view_once?.state === 1 || !messageData.file_path);
</script>

<div class="min-w-[200px] px-3 py-2 text-[13.5px]">
  {#if messageData.file_path && messageData.message_type === TYPE.VIEW_ONCE_IMAGE}
    <img
      class="mb-1.5 max-h-[280px] w-full rounded object-cover"
      src="/files/WhatsApp/{messageData.file_path}"
      alt={label}
      loading="lazy"
    />
  {:else if messageData.file_path && messageData.message_type === TYPE.VIEW_ONCE_VIDEO}
    <!-- svelte-ignore a11y_media_has_caption -->
    <video class="mb-1.5 max-h-[280px] w-full rounded bg-black" controls src="/files/WhatsApp/{messageData.file_path}"></video>
  {:else if messageData.file_path && messageData.message_type === TYPE.VIEW_ONCE_AUDIO}
    <!-- svelte-ignore a11y_media_has_caption -->
    <audio class="mb-1.5 w-full" controls src="/files/WhatsApp/{messageData.file_path}"></audio>
  {/if}

  <div class="flex items-center gap-2 text-xs text-black/65 dark:text-white/70">
    <span class="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-wa-accent text-[11px] font-bold text-wa-accent dark:border-wa-accent-dark dark:text-wa-accent-dark">
      1
    </span>
    <span class="material-icons !text-[15px]">{icon}</span>
    <span class="italic">{label}{isOpened ? ' · Opened' : ''}</span>
  </div>

  {#if messageData.text_data || messageData.media_caption}
    <div class="mt-1 text-[13px] whitespace-pre-line">
      {messageData.text_data ?? messageData.media_caption}
    </div>
  {/if}

  <div class="mt-1 flow-root">
    <Time {messageData} />
  </div>
</div>
