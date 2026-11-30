<script lang="ts">
  import Caption from '../components/Caption.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();
</script>

<div class="relative p-1 text-[0.9em] break-words">
  <a href="/files/WhatsApp/{messageData.file_path}" target="_blank" rel="noreferrer">
    <img
      class="block h-[400px] w-full min-w-[13vw] rounded object-cover"
      src="/files/WhatsApp/{messageData.file_path}"
      alt={messageData.media_caption ?? messageData.text_data ?? 'Image'}
    />
  </a>
  <Caption {messageData} />
</div>
