<script lang="ts">
  import Caption from '../components/Caption.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();
</script>

<div class="relative p-1 text-[0.9em] break-words">
  {#if messageData.file_path}
    <!-- svelte-ignore a11y_media_has_caption -->
    <video
      class="block min-w-[13vw] max-w-full rounded bg-black/15 object-cover dark:bg-black/40"
      autoplay
      loop
      muted
      playsinline
      poster={messageData.thumbnail ? `data:image/jpeg;base64,${messageData.thumbnail}` : undefined}
      width={messageData.width ?? undefined}
      height={messageData.height ?? undefined}
    >
      <source src="/files/WhatsApp/{messageData.file_path}" />
    </video>
  {:else}
    <div class="flex h-28 w-44 items-center justify-center rounded bg-black/10 text-xs italic opacity-60 dark:bg-white/10">
      GIF unavailable
    </div>
  {/if}
  <Caption {messageData} timePrefix="GIF" />
</div>
