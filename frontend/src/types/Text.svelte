<script lang="ts">
  import emojiRegex from 'emoji-regex';
  import Time from '../components/Time.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const isSingleEmoji = $derived.by(() => {
    const text = messageData.text_data;
    if (!text) return false;
    const regex = emojiRegex();
    const match = regex.exec(text);
    return Boolean(match && match[0] && match[0] === text);
  });
</script>

<div
  class={isSingleEmoji
    ? 'relative px-5 pt-5 pb-[15px] text-[4em] leading-none break-words whitespace-pre-line'
    : 'px-2 pt-[5px] pb-[3px] text-[0.9em] leading-[1.2] break-words whitespace-pre-line'}
>
  {messageData.text_data}
  <Time {messageData} isEmoji={isSingleEmoji} />
</div>
