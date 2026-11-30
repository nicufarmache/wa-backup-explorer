<script lang="ts">
  import { STATUS } from '../consts';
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

  const checkInfo = $derived.by(() => {
    if (!messageData.isSent) return null;
    const st = messageData.status;
    if (st === STATUS.READ_BY_RECIPIENT || st === STATUS.PLAYED) {
      return { icon: 'done_all', blue: true, title: st === STATUS.PLAYED ? 'Played' : 'Read' };
    }
    if (st === STATUS.DEVICE) {
      return { icon: 'done_all', blue: false, title: 'Delivered' };
    }
    if (st === STATUS.SERVER) {
      return { icon: 'done', blue: false, title: 'Sent' };
    }
    return null;
  });
</script>

<span
  title="{messageData.date} {messageData.time}"
  class="inline-flex items-center gap-0.5 {isOverlay
    ? 'absolute right-0 bottom-0 left-0 m-1 justify-end rounded-b bg-gradient-to-b from-transparent to-black/40 px-1.5 pt-3 pb-1 text-right text-[11px] leading-none text-white'
    : 'float-right mt-[7px] ml-4 text-[11px] leading-none text-black/50 dark:text-white/55'} {isEmoji
    ? 'absolute right-0 bottom-0 !mr-1 !mb-1'
    : ''} {withBubble
    ? 'rounded bg-white/95 !px-1.5 !py-1 !text-black/70 shadow-sm dark:bg-[#202c33]/95 dark:!text-white/80'
    : ''}"
>
  {#if messageData.pinned}
    <span class="material-icons !text-[11px] opacity-75" title="Pinned message">push_pin</span>
  {/if}
  {#if messageData.ephemeral}
    <span class="material-icons !text-[11px] opacity-75" title="Disappearing message">timer</span>
  {/if}
  {#if messageData.starred === 1}
    <span class="text-[10px] text-amber-500" title="Starred message">★</span>
  {/if}
  {#if messageData.edited}
    <span class="mr-0.5 text-[10px] italic opacity-80" title="Edited">Edited</span>
  {/if}
  {#if messageData.newsletter_info?.view_count}
    <span class="mr-1 inline-flex items-center gap-0.5 text-[10px] opacity-75" title="Channel views">
      <span class="material-icons !text-[11px]">visibility</span>
      {messageData.newsletter_info.view_count}
    </span>
  {/if}
  {prefix ? `${prefix} ` : ''}{messageData.time}
  {#if checkInfo}
    <span
      class="material-icons ml-0.5 !text-[14px] leading-none {checkInfo.blue
        ? 'text-[#53bdeb]'
        : 'opacity-75'}"
      title={checkInfo.title}
    >
      {checkInfo.icon}
    </span>
  {/if}
</span>
