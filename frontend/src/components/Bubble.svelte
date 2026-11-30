<script lang="ts">
  import type { Snippet } from 'svelte';
  import { TYPE } from '../consts';
  import type { MessageData } from '../types';

  let {
    messageData,
    children,
    outside,
  }: {
    messageData: MessageData;
    children?: Snippet;
    outside?: Snippet;
  } = $props();

  let showDebug = $state(false);
  let copied = $state(false);

  const narrowTypes: number[] = [TYPE.IMAGE, TYPE.GIF, TYPE.VIDEO, TYPE.AUDIO];

  const isNarrow = $derived(
    narrowTypes.includes(messageData.media_wa_type ?? messageData.message_type),
  );
  const isFirst = $derived(!messageData.isStatus && messageData.isFirstFromUser);

  const redactedData = $derived.by(() => {
    const copy: MessageData = { ...messageData };
    if (copy.quoted?.thumbnail) {
      copy.quoted = { ...copy.quoted, thumbnail: 'REDACTED' };
    }
    if (copy.thumbnail) {
      copy.thumbnail = 'REDACTED';
    }
    return copy;
  });

  $effect(() => {
    void messageData._id;
    showDebug = false;
  });

  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#/chat/${messageData.chat_row_id}/msg/${messageData._id}`;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
      setTimeout(() => (copied = false), 1500);
    } catch {
      window.location.hash = `#/chat/${messageData.chat_row_id}/msg/${messageData._id}`;
    }
  };
</script>

{#if messageData.isFirstOnDay}
  <li class="my-3 flex justify-center">
    <span
      class="rounded-lg bg-white/90 px-3 py-1 text-[11.5px] font-medium text-[#54656f] shadow-sm dark:bg-[#182229]/95 dark:text-[#8696a0]"
    >
      {messageData.date}
    </span>
  </li>
{/if}

<li
  id="msg-{messageData._id}"
  data-key-id={messageData.key_id}
  class="group relative flex items-center px-[max(16px,7%)] transition-colors {messageData.isStatus
    ? 'justify-center'
    : messageData.isSent
      ? 'justify-end'
      : 'justify-start'}"
>
  <div
    class="{isNarrow ? 'max-w-[380px]' : 'max-w-[68%]'} {isFirst ? 'mt-2.5 mb-0.5' : 'my-0.5'}"
  >
    <div
      class="relative flex flex-col rounded-lg shadow-[0_1px_1px_rgba(0,0,0,0.12)] {messageData.isStatus
        ? 'bg-white/85 text-[#54656f] dark:bg-[#182229]/95 dark:text-[#8696a0]'
        : messageData.isSent
          ? 'bg-wa-sent text-[#111b21] dark:bg-wa-sent-dark dark:text-[#e9edef]'
          : 'bg-wa-recv text-[#111b21] dark:bg-wa-recv-dark dark:text-[#e9edef]'} {isFirst &&
      messageData.isSent
        ? 'bubble-tail-right rounded-tr-none'
        : isFirst && !messageData.isSent
          ? 'bubble-tail-left rounded-tl-none'
          : ''}"
    >
      <!-- Hover action buttons (Copy link & Debug info) -->
      <div
        class="absolute top-1 right-1 z-10 hidden items-center gap-0.5 rounded bg-white/85 px-1 py-0.5 shadow-sm group-hover:flex dark:bg-[#111b21]/85"
      >
        <button
          type="button"
          onclick={copyLink}
          title={copied ? 'Copied link!' : 'Copy direct link to message'}
          aria-label="Copy link to message"
          class="cursor-pointer border-0 bg-transparent p-0 text-[13px] leading-none text-black/60 hover:text-wa-accent dark:text-white/60 dark:hover:text-wa-accent-dark"
        >
          <span class="material-icons !text-[13px]">{copied ? 'check' : 'link'}</span>
        </button>
        <button
          type="button"
          onclick={() => (showDebug = !showDebug)}
          title="Toggle raw message metadata"
          aria-label="Toggle message debug info"
          class="cursor-pointer border-0 bg-transparent p-0 text-[13px] leading-none text-black/60 hover:text-wa-accent dark:text-white/60 dark:hover:text-wa-accent-dark"
        >
          <span class="material-icons !text-[13px]">info_outline</span>
        </button>
      </div>

      {#if showDebug}
        <div
          class="border-b border-black/10 px-2.5 py-1.5 font-mono text-[10px] leading-[1.3] break-words whitespace-pre-wrap dark:border-white/10"
        >
          <div>{JSON.stringify(redactedData, null, 2)}</div>
        </div>
      {/if}

      {@render children?.()}
    </div>
    {@render outside?.()}
  </div>
</li>
