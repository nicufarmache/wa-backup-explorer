<script lang="ts">
  import Time from '../components/Time.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();
</script>

<div class="px-2.5 py-1 text-[0.6em] leading-[1.2] break-words whitespace-pre-line opacity-50">
  Unknown type {messageData.message_type}
  <Time {messageData} />
</div>
