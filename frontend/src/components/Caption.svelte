<script lang="ts">
  import Time from './Time.svelte';
  import type { MessageData } from '../types';

  let {
    messageData,
    withBubble = false,
    forceText = false,
    timePrefix = null,
  }: {
    messageData: MessageData;
    withBubble?: boolean;
    forceText?: boolean;
    timePrefix?: string | null;
  } = $props();
</script>

{#if forceText || withBubble || messageData.text_data !== null}
  <div class="mt-0.5 px-1 leading-[1.2]">
    {messageData.text_data ?? ''}&nbsp;<Time
      {messageData}
      prefix={timePrefix}
      {withBubble}
    />
  </div>
{:else}
  <Time {messageData} isOverlay={true} prefix={timePrefix} />
{/if}
