<script lang="ts">
  import Caption from '../components/Caption.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();
</script>

<div class="relative p-1 text-[0.9em] break-words">
  <!-- svelte-ignore a11y_media_has_caption -->
  <video class="block h-[400px] w-auto min-w-[13vw] max-w-full rounded bg-black" controls>
    <source src="/files/WhatsApp/{messageData.file_path}" />
  </video>
  <Caption {messageData} />
</div>
