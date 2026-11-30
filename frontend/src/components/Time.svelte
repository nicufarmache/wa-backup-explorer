<script lang="ts">
  import type { MessageData } from '../types';

  let {
    messageData,
    isOverlay = false,
    isEmoji = false,
    prefix = null,
    withBubble = false,
  }: {
    messageData: MessageData;
    isOverlay?: boolean;
    isEmoji?: boolean;
    prefix?: string | null;
    withBubble?: boolean;
  } = $props();
</script>

<span
  title="{messageData.date} {messageData.time}"
  class="inline-flex items-center gap-0.5 {isOverlay
    ? 'absolute right-0 bottom-0 left-0 m-1 justify-end rounded-b bg-gradient-to-b from-transparent to-black/40 px-1.5 pt-3 pb-1 text-right text-[11px] leading-none text-white'
    : 'float-right mt-[7px] -mr-[2px] ml-4 text-[11px] leading-none text-black/50 dark:text-white/55'} {isEmoji
    ? 'absolute right-0 bottom-0 !mr-1 !mb-1'
    : ''} {withBubble
    ? 'rounded bg-white/95 !px-1.5 !py-1 !text-black/70 shadow-sm dark:bg-[#202c33]/95 dark:!text-white/80'
    : ''}"
>
  {#if messageData.starred === 1}
    <span class="text-[10px] text-amber-500" title="Starred message">★</span>
  {/if}
  {prefix ? `${prefix} ` : ''}{messageData.time}
</span>
