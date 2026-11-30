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
  class="{isOverlay
    ? 'absolute right-0 bottom-0 left-0 m-1 rounded-b bg-gradient-to-b from-transparent to-black/20 px-1 pt-2.5 pb-1 text-right text-[0.7rem] leading-none text-white opacity-100'
    : 'float-right mt-[9px] -mr-[5px] ml-[30px] text-[0.7rem] leading-none opacity-50'} {isEmoji
    ? 'absolute right-0 bottom-0 !mr-[3px] !mb-[2px]'
    : ''} {withBubble
    ? 'rounded bg-white !p-[5px] !opacity-100 shadow-[0_1px_2px_-1.5px_#000]'
    : ''}"
>
  {prefix ?? ''} {messageData.time}
</span>
