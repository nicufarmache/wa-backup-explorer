<script lang="ts">
  import { onMount } from 'svelte';
  import { selectChat } from '../state.svelte';
  import { formatDuration, getInitials } from '../utils/messages';
  import type { CallLogItem } from '../types';

  let calls = $state<CallLogItem[]>([]);
  let hasMore = $state(false);
  let loading = $state(true);
  let filter = $state<'all' | 'missed' | 'video' | 'voice' | 'group'>('all');
  let summary = $state({ total: 0, video: 0, missed: 0, total_duration: 0 });
  let offset = 0;

  const fetchCalls = async (reset = true) => {
    if (reset) {
      offset = 0;
      loading = true;
    }
    try {
      const res = await fetch(`/v1/calls?filter=${filter}&offset=${offset}&limit=60`);
      const data = await res.json();
      calls = reset ? data.calls : [...calls, ...data.calls];
      hasMore = data.hasMore;
      if (data.summary) summary = data.summary;
      offset = calls.length;
    } catch (err) {
      console.error(err);
    } finally {
      loading = false;
    }
  };

  onMount(() => {
    void fetchCalls(true);
  });

  const setFilter = (f: typeof filter) => {
    filter = f;
    void fetchCalls(true);
  };

  const isMissed = (c: CallLogItem) => !c.from_me && [2, 4, 6].includes(c.call_result);

  const callStatusLabel = (c: CallLogItem) => {
    if (c.duration > 0) return formatDuration(c.duration);
    if (c.call_result === 3) return 'Declined';
    if (isMissed(c)) return 'Missed';
    if (c.from_me) return 'No answer';
    return 'Ended';
  };

  const formatDate = (ts: number) =>
    Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(ts);
</script>

<div class="flex h-screen flex-1 flex-col overflow-hidden bg-white dark:bg-[#111b21]">
  <header class="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-black/10 px-6 py-4 dark:border-white/10">
    <div>
      <h1 class="text-lg font-semibold text-[#111b21] dark:text-[#e9edef]">Call History</h1>
      <p class="text-xs text-black/55 dark:text-white/55">
        {summary.total.toLocaleString()} calls · {summary.video.toLocaleString()} video · {summary.missed.toLocaleString()} missed · {Math.round((summary.total_duration || 0) / 60).toLocaleString()} mins total
      </p>
    </div>

    <div class="flex flex-wrap gap-1.5 text-xs">
      {#each [
        { id: 'all', label: 'All' },
        { id: 'missed', label: 'Missed' },
        { id: 'video', label: 'Video' },
        { id: 'voice', label: 'Voice' },
        { id: 'group', label: 'Group' },
      ] as tab (tab.id)}
        <button
          type="button"
          onclick={() => setFilter(tab.id as typeof filter)}
          class="cursor-pointer rounded-full px-3 py-1 font-medium transition-colors {filter === tab.id
            ? 'bg-wa-accent text-white dark:bg-wa-accent-dark dark:text-[#111b21]'
            : 'bg-black/5 text-black/65 hover:bg-black/10 dark:bg-white/10 dark:text-white/70 dark:hover:bg-white/15'}"
        >
          {tab.label}
        </button>
      {/each}
    </div>
  </header>

  <div class="flex-1 overflow-y-auto px-6 py-4">
    {#if loading}
      <div class="py-12 text-center text-xs text-black/50 dark:text-white/50">Loading call history...</div>
    {:else if calls.length === 0}
      <div class="py-12 text-center text-xs text-black/50 dark:text-white/50">No calls found for this filter.</div>
    {:else}
      <div class="mx-auto max-w-3xl divide-y divide-black/6 dark:divide-white/8">
        {#each calls as c (c._id)}
          {@const missed = isMissed(c)}
          <div class="flex items-center gap-3 py-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold {missed
                ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                : 'bg-wa-accent/15 text-wa-accent dark:bg-wa-accent-dark/20 dark:text-wa-accent-dark'}"
            >
              {getInitials(c.name)}
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="truncate text-sm font-medium {missed ? 'text-red-600 dark:text-red-400' : 'text-[#111b21] dark:text-[#e9edef]'}">
                  {c.name}
                </span>
                {#if c.is_group}
                  <span class="rounded bg-black/6 px-1.5 py-0.5 text-[10px] font-medium text-black/60 dark:bg-white/10 dark:text-white/60">
                    Group
                  </span>
                {/if}
              </div>

              <div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-black/55 dark:text-white/55">
                <span class="material-icons !text-[14px] {missed ? 'text-red-500' : c.from_me ? 'text-emerald-600 dark:text-emerald-400' : 'text-sky-600 dark:text-sky-400'}">
                  {c.from_me ? 'call_made' : missed ? 'call_missed' : 'call_received'}
                </span>
                <span>{c.video_call ? 'Video' : 'Voice'}</span>
                <span>·</span>
                <span>{callStatusLabel(c)}</span>
                <span>·</span>
                <span>{formatDate(c.timestamp)}</span>
              </div>

              {#if c.participants.length > 0}
                <div class="mt-1 truncate text-[11px] text-black/45 dark:text-white/45">
                  Participants: {c.participants.map((p) => p.name).join(', ')}
                </div>
              {/if}
            </div>

            {#if c.chat_id}
              <button
                type="button"
                onclick={() => c.chat_id && selectChat(c.chat_id)}
                title="Open chat"
                class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-black/50 hover:bg-black/6 hover:text-wa-accent dark:text-white/50 dark:hover:bg-white/10 dark:hover:text-wa-accent-dark"
              >
                <span class="material-icons !text-[18px]">chat</span>
              </button>
            {/if}
          </div>
        {/each}
      </div>

      {#if hasMore}
        <div class="py-4 text-center">
          <button
            type="button"
            onclick={() => fetchCalls(false)}
            class="cursor-pointer rounded-full bg-black/6 px-4 py-1.5 text-xs font-medium hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
          >
            Load more calls
          </button>
        </div>
      {/if}
    {/if}
  </div>
</div>
