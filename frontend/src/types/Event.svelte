<script lang="ts">
  import Time from '../components/Time.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const ev = $derived(messageData.event);

  const formatEventTime = (ts: number | null) => {
    if (!ts) return '';
    // WhatsApp stores start_time in seconds or ms depending on version
    const ms = ts < 1e12 ? ts * 1000 : ts;
    return Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(ms);
  };

  const goingList = $derived(ev?.responses.filter((r) => r.response === 1) ?? []);
  const cantGoList = $derived(ev?.responses.filter((r) => r.response === 2) ?? []);
</script>

<div class="min-w-[240px] max-w-[340px] px-3 pt-2 pb-1.5 text-[13.5px]">
  <div class="mb-1 flex items-center justify-between gap-2">
    <span class="inline-flex items-center gap-1 text-[11px] font-medium text-wa-accent dark:text-wa-accent-dark">
      <span class="material-icons !text-[15px]">event</span>
      <span>Event</span>
    </span>
    {#if ev?.is_canceled}
      <span class="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-400">
        Canceled
      </span>
    {/if}
  </div>

  <div class="font-semibold leading-snug text-[#111b21] dark:text-[#e9edef]">
    {ev?.name ?? messageData.text_data ?? 'Event'}
  </div>

  {#if ev?.start_time}
    <div class="mt-1 flex items-center gap-1 text-xs text-black/65 dark:text-white/70">
      <span class="material-icons !text-[14px]">schedule</span>
      <span>{formatEventTime(ev.start_time)}</span>
    </div>
  {/if}

  {#if ev?.location_name || ev?.location_address}
    <div class="mt-1 flex items-start gap-1 text-xs text-black/65 dark:text-white/70">
      <span class="material-icons mt-0.5 !text-[14px]">place</span>
      <span>{[ev.location_name, ev.location_address].filter(Boolean).join(' · ')}</span>
    </div>
  {/if}

  {#if ev?.description}
    <p class="mt-1.5 text-xs whitespace-pre-line text-black/75 dark:text-white/75">
      {ev.description}
    </p>
  {/if}

  {#if ev?.join_link}
    <a
      href={ev.join_link}
      target="_blank"
      rel="noreferrer"
      class="mt-1.5 inline-flex items-center gap-1 text-xs text-[#027eb5] underline dark:text-[#53bdeb]"
    >
      <span class="material-icons !text-[14px]">videocam</span>
      <span>Join call link</span>
    </a>
  {/if}

  {#if ev && ev.responses.length > 0}
    <div class="mt-2 border-t border-black/8 pt-1.5 text-[11px] text-black/65 dark:border-white/10 dark:text-white/65">
      {#if goingList.length > 0}
        <div>
          <b class="text-wa-accent dark:text-wa-accent-dark">Going ({goingList.length}):</b>
          {goingList.map((r) => r.sender_name).join(', ')}
        </div>
      {/if}
      {#if cantGoList.length > 0}
        <div class="mt-0.5">
          <b>Can't go ({cantGoList.length}):</b>
          {cantGoList.map((r) => r.sender_name).join(', ')}
        </div>
      {/if}
    </div>
  {/if}

  <div class="mt-1 flow-root">
    <Time {messageData} />
  </div>
</div>
