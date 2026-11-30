<script lang="ts">
  import Time from './Time.svelte';
  import { appState } from '../state.svelte';
  import { formatWhatsAppText } from '../utils/messages';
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

  const captionText = $derived(messageData.text_data ?? messageData.media_caption ?? null);
  const formattedHtml = $derived(
    captionText ? formatWhatsAppText(captionText, appState.highlightQuery) : '',
  );
</script>

{#if forceText || withBubble || captionText !== null}
  <div class="mt-0.5 px-1 leading-[1.25] whitespace-pre-line">
    {#if formattedHtml}
      {@html formattedHtml}&nbsp;
    {/if}
    <Time {messageData} prefix={timePrefix} {withBubble} />
  </div>
{:else}
  <Time {messageData} isOverlay={true} prefix={timePrefix} />
{/if}
