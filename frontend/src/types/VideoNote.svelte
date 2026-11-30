<script lang="ts">
  import Time from '../components/Time.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();
</script>

<div class="flex flex-col items-center p-2">
  {#if messageData.file_path}
    <div class="relative h-[220px] w-[220px] overflow-hidden rounded-full border-2 border-wa-accent/40 bg-black shadow-md">
      <!-- svelte-ignore a11y_media_has_caption -->
      <video
        class="h-full w-full object-cover"
        controls
        playsinline
        src="/files/WhatsApp/{messageData.file_path}"
      ></video>
    </div>
  {:else}
    <div class="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-black/10 text-xs opacity-60 dark:bg-white/10">
      <span class="material-icons !text-[24px]">videocam_off</span>
      <span class="text-[10px]">Video note</span>
    </div>
  {/if}
  <div class="mt-1 flow-root w-full">
    <Time {messageData} prefix="Video note ·" />
  </div>
</div>
