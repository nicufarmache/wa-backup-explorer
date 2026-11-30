<script lang="ts">
  import Time from '../components/Time.svelte';
  import { getInitials } from '../utils/messages';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const cards = $derived(
    messageData.vcards && messageData.vcards.length > 0
      ? messageData.vcards
      : [{ fn: messageData.text_data || 'Contact', phones: [], org: null, raw: '' }],
  );
</script>

<div class="min-w-[220px] max-w-[320px] p-1.5 text-[13.5px]">
  <div class="space-y-1.5">
    {#each cards as card, idx (idx)}
      <div class="flex items-center gap-2.5 rounded-md bg-black/5 px-2.5 py-2 dark:bg-black/25">
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-wa-accent/20 text-xs font-semibold text-wa-accent dark:bg-wa-accent-dark/25 dark:text-wa-accent-dark"
        >
          {getInitials(card.fn)}
        </div>
        <div class="min-w-0 flex-1">
          <div class="truncate font-medium text-[#111b21] dark:text-[#e9edef]">{card.fn}</div>
          {#if card.org}
            <div class="truncate text-[11px] text-black/55 dark:text-white/55">{card.org}</div>
          {/if}
          {#each card.phones as phone}
            <div class="truncate font-mono text-[11px] text-black/65 dark:text-white/65">{phone}</div>
          {/each}
        </div>
      </div>
    {/each}
  </div>
  <div class="mt-1 flow-root px-1">
    <Time {messageData} />
  </div>
</div>
