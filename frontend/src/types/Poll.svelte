<script lang="ts">
  import Time from '../components/Time.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  let expanded = $state(false);

  const poll = $derived(messageData.poll);
  const totalVotes = $derived(
    poll ? poll.options.reduce((sum, o) => sum + (o.vote_total || 0), 0) : 0,
  );
  const maxVotes = $derived(
    poll ? Math.max(1, ...poll.options.map((o) => o.vote_total || 0)) : 1,
  );
</script>

<div class="min-w-[240px] max-w-[340px] px-3 pt-2 pb-1.5 text-[13.5px]">
  <div class="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-wa-accent dark:text-wa-accent-dark">
    <span class="material-icons !text-[15px]">poll</span>
    <span>
      {poll?.selectable_options_count === 1 ? 'Poll · Select one' : 'Poll · Select one or more'}
    </span>
  </div>

  <div class="mb-2.5 font-semibold leading-snug text-[#111b21] dark:text-[#e9edef]">
    {messageData.text_data ?? 'Poll'}
  </div>

  {#if poll && poll.options.length > 0}
    <div class="space-y-2">
      {#each poll.options as opt (opt.id)}
        {@const pct = totalVotes > 0 ? Math.round((opt.vote_total / maxVotes) * 100) : 0}
        <div class="space-y-0.5">
          <div class="flex items-baseline justify-between gap-2 text-[13px]">
            <span class="break-words">{opt.name}</span>
            <span class="shrink-0 text-[11px] font-medium text-black/55 dark:text-white/60">
              {opt.vote_total}
            </span>
          </div>
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
            <div
              class="h-full rounded-full bg-wa-accent transition-all dark:bg-wa-accent-dark"
              style:width="{pct}%"
            ></div>
          </div>
          {#if expanded && opt.voters.length > 0}
            <div class="text-[11px] text-black/55 dark:text-white/55">
              {opt.voters.join(', ')}
            </div>
          {/if}
        </div>
      {/each}
    </div>

    {#if totalVotes > 0}
      <button
        type="button"
        onclick={() => (expanded = !expanded)}
        class="mt-2.5 w-full cursor-pointer border-t border-black/8 pt-1.5 text-center text-xs font-medium text-wa-accent hover:underline dark:border-white/10 dark:text-wa-accent-dark"
      >
        {expanded ? 'Hide votes' : `View votes (${totalVotes})`}
      </button>
    {/if}
  {/if}

  <div class="mt-1 flow-root">
    <Time {messageData} />
  </div>
</div>
