<script lang="ts">
  import type { Snippet } from 'svelte';
  import { TYPE } from '../consts';
  import Reactions from './Reactions.svelte';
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
  let showReceipts = $state(false);
  let receiptsLoading = $state(false);
  let receipts = $state<
    {
      name: string;
      delivered_timestamp: number | null;
      read_timestamp: number | null;
      played_timestamp: number | null;
    }[]
  >([]);
  let copied = $state(false);

  const narrowTypes: number[] = [TYPE.IMAGE, TYPE.GIF, TYPE.VIDEO, TYPE.AUDIO, TYPE.ALBUM, TYPE.VIDEO_NOTE];

  const isNarrow = $derived(
    narrowTypes.includes(messageData.media_wa_type ?? messageData.message_type),
  );
  const isFirst = $derived(!messageData.isStatus && messageData.isFirstFromUser);
  const isForwarded = $derived(
    Boolean(messageData.forwarded) || (messageData.origination_flags & 1) === 1,
  );
  const isFrequentlyForwarded = $derived(
    (messageData.forwarded?.score ?? 0) >= 5 || (messageData.origination_flags & 2) === 2,
  );

  const redactedData = $derived.by(() => {
    const copy: MessageData = { ...messageData };
    if (copy.quoted?.thumbnail) {
      copy.quoted = { ...copy.quoted, thumbnail: 'REDACTED' };
    }
    if (copy.thumbnail) {
      copy.thumbnail = 'REDACTED';
    }
    if (copy.audio_waveform) {
      copy.audio_waveform = [copy.audio_waveform.length];
    }
    return copy;
  });

  $effect(() => {
    void messageData._id;
    showDebug = false;
    showReceipts = false;
    receipts = [];
  });

  const toggleReceipts = async () => {
    showReceipts = !showReceipts;
    if (showReceipts && receipts.length === 0) {
      receiptsLoading = true;
      try {
        const res = await fetch(`/v1/messages/${messageData._id}/receipts`);
        const data = await res.json();
        receipts = data.receipts ?? [];
      } catch {
        receipts = [];
      } finally {
        receiptsLoading = false;
      }
    }
  };

  const formatTs = (ts: number | null) =>
    ts ? Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' }).format(ts) : '—';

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
      <!-- Hover action buttons (Copy link, Receipts, Debug info) -->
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
        {#if messageData.isSent}
          <button
            type="button"
            onclick={toggleReceipts}
            title="Read & delivery receipts"
            aria-label="Read and delivery receipts"
            class="cursor-pointer border-0 bg-transparent p-0 text-[13px] leading-none text-black/60 hover:text-wa-accent dark:text-white/60 dark:hover:text-wa-accent-dark"
          >
            <span class="material-icons !text-[13px]">done_all</span>
          </button>
        {/if}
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

      {#if showReceipts}
        <div
          class="border-b border-black/10 px-2.5 py-1.5 text-[11px] dark:border-white/10"
        >
          <div class="mb-1 font-semibold text-black/70 dark:text-white/75">Message Receipts</div>
          {#if receiptsLoading}
            <div class="opacity-60">Loading receipts...</div>
          {:else if receipts.length === 0}
            <div class="opacity-60">No individual receipt records stored.</div>
          {:else}
            <div class="max-h-32 space-y-1 overflow-y-auto">
              {#each receipts as rec}
                <div class="flex items-center justify-between gap-2">
                  <span class="truncate font-medium">{rec.name}</span>
                  <span class="shrink-0 text-[10px] opacity-70">
                    {#if rec.read_timestamp}
                      Read {formatTs(rec.read_timestamp)}
                    {:else if rec.delivered_timestamp}
                      Delivered {formatTs(rec.delivered_timestamp)}
                    {:else}
                      Sent
                    {/if}
                  </span>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      {/if}

      {#if showDebug}
        <div
          class="border-b border-black/10 px-2.5 py-1.5 font-mono text-[10px] leading-[1.3] break-words whitespace-pre-wrap dark:border-white/10"
        >
          <div>{JSON.stringify(redactedData, null, 2)}</div>
        </div>
      {/if}

      {#if !messageData.isStatus && (isForwarded || messageData.broadcast === 1 || messageData.bot_info)}
        <div class="flex items-center gap-2 px-2.5 pt-1 text-[11px] italic text-black/55 dark:text-white/55">
          {#if isForwarded}
            <span class="inline-flex items-center gap-0.5">
              <span class="material-icons !text-[13px]">
                {isFrequentlyForwarded ? 'fast_forward' : 'forward'}
              </span>
              {isFrequentlyForwarded ? 'Forwarded many times' : 'Forwarded'}
            </span>
          {/if}
          {#if messageData.broadcast === 1}
            <span class="inline-flex items-center gap-0.5">
              <span class="material-icons !text-[13px]">campaign</span>
              Broadcast
            </span>
          {/if}
          {#if messageData.bot_info}
            <span class="inline-flex items-center gap-0.5 not-italic font-medium text-indigo-600 dark:text-indigo-400">
              <span class="material-icons !text-[13px]">smart_toy</span>
              AI
            </span>
          {/if}
        </div>
      {/if}

      {@render children?.()}
    </div>
    {@render outside?.()}
    {#if messageData.reactions && messageData.reactions.length > 0}
      <Reactions reactions={messageData.reactions} isSent={messageData.isSent} />
    {/if}
  </div>
</li>
