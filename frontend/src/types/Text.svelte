<script lang="ts">
  import emojiRegex from 'emoji-regex';
  import Time from '../components/Time.svelte';
  import { appState } from '../state.svelte';
  import { formatWhatsAppText } from '../utils/messages';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const isSingleEmoji = $derived.by(() => {
    const text = messageData.text_data;
    if (!text) return false;
    const regex = emojiRegex();
    const match = regex.exec(text);
    return Boolean(match && match[0] && match[0] === text);
  });

  const formattedHtml = $derived(
    isSingleEmoji
      ? ''
      : formatWhatsAppText(messageData.text_data ?? '', appState.highlightQuery),
  );
</script>

<div
  class={isSingleEmoji
    ? 'relative px-5 pt-4 pb-4 text-[3.5em] leading-none break-words whitespace-pre-line'
    : 'px-2.5 pt-1.5 pb-1.5 text-[14px] leading-[1.35] break-words whitespace-pre-line'}
>
  {#if isSingleEmoji}
    {messageData.text_data}
  {:else}
    {@html formattedHtml}
  {/if}
  <Time {messageData} isEmoji={isSingleEmoji} />
</div>
