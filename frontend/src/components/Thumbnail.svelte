<script lang="ts">
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const src = $derived(
    messageData.thumbnail ? `data:image/jpeg;base64,${messageData.thumbnail}` : '',
  );
</script>

<div class="mx-1 my-0.5 flex h-[91px] overflow-hidden rounded-lg bg-neutral-500 leading-none">
  <img class="h-full w-full object-contain" {src} alt="thumbnail" />
</div>
