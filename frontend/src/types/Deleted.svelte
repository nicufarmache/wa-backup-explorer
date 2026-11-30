<script lang="ts">
  import Time from '../components/Time.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const deletedText = $derived(
    messageData.revoked?.admin_name
      ? `This message was deleted by admin ${messageData.revoked.admin_name}`
      : 'This message was deleted',
  );
</script>

<div class="px-2.5 py-1 text-[0.9em] leading-[1.2] break-words whitespace-pre-line italic opacity-60">
  <span class="material-icons mr-1 align-bottom !text-[15px]">block</span>
  {deletedText}
  <Time {messageData} />
</div>
