<script lang="ts">
  import { onMount } from 'svelte';
  import { appState, selectChat } from '../state.svelte';
  import { TYPE } from '../consts';
  import type { StatsResponse } from '../types';

  let scopeChatId = $state<string>('');
  let stats = $state<StatsResponse | null>(null);
  let loading = $state(false);

  const loadStats = async () => {
    loading = true;
    try {
      const url = scopeChatId ? `/v1/stats?chatId=${scopeChatId}` : '/v1/stats';
      const res = await fetch(url);
      stats = await res.json();
    } catch (err) {
      console.error(err);
    } finally {
      loading = false;
    }
  };

  onMount(() => {
    loadStats();
  });

  const typeLabel = (t: number) => {
    switch (t) {
      case TYPE.TEXT: return 'Text';
      case TYPE.IMAGE: return 'Photos';
      case TYPE.AUDIO: return 'Audio / Voice';
      case TYPE.VIDEO: return 'Videos';
      case TYPE.VIDEO_NOTE: return 'Video Notes';
      case TYPE.FILE: return 'Documents';
      case TYPE.GIF: return 'GIFs';
      case TYPE.STICKER: return 'Stickers';
      case TYPE.DELETED:
      case TYPE.ADMIN_REVOKED: return 'Deleted';
      case TYPE.LOCATION:
      case TYPE.LIVE_LOCATION: return 'Locations';
      case TYPE.CONTACT:
      case TYPE.MULTI_CONTACT: return 'Contacts';
      case TYPE.POLL: return 'Polls';
      case TYPE.EVENT: return 'Events';
      case TYPE.ALBUM: return 'Albums';
      case TYPE.CALL:
      case TYPE.MISSED_CALL:
      case TYPE.CALL_LOG: return 'Calls';
      case TYPE.VIEW_ONCE_IMAGE:
      case TYPE.VIEW_ONCE_VIDEO:
      case TYPE.VIEW_ONCE_AUDIO: return 'View-Once';
      case TYPE.SYSTEM: return 'System Events';
      default: return `Other (${t})`;
    }
  };

  const maxYearCount = $derived(
    stats?.byYear.reduce((m, y) => Math.max(m, y.count), 1) ?? 1,
  );
  const maxChatCount = $derived(
    stats?.topChats.reduce((m, c) => Math.max(m, c.count), 1) ?? 1,
  );
  const maxSenderCount = $derived(
    stats?.topSenders.reduce((m, s) => Math.max(m, s.count), 1) ?? 1,
  );
</script>

<section class="flex h-screen flex-1 flex-col bg-wa-sidebar dark:bg-wa-sidebar-dark">
  <header
    class="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-black/10 bg-wa-header px-5 dark:border-white/10 dark:bg-wa-header-dark"
  >
    <div class="flex items-center gap-2">
      <span class="material-icons text-wa-accent dark:text-wa-accent-dark">bar_chart</span>
      <h1 class="text-base font-semibold text-[#111b21] dark:text-[#e9edef]">Archive Statistics</h1>
    </div>

    <select
      bind:value={scopeChatId}
      onchange={loadStats}
      class="max-w-[260px] rounded-lg border border-black/15 bg-transparent px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-[#202c33]"
    >
      <option value="">All Chats (Global)</option>
      {#each appState.chats as chat (chat.id)}
        <option value={String(chat.id)}>{chat.name}</option>
      {/each}
    </select>
  </header>

  <div class="flex-1 overflow-y-auto p-6">
    {#if loading || !stats}
      <div class="py-12 text-center text-xs text-black/50 dark:text-white/50">
        Calculating archive stats...
      </div>
    {:else}
      <div class="mx-auto max-w-4xl space-y-6">
        <!-- Overview Cards -->
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div class="rounded-xl border border-black/8 p-4 dark:border-white/10">
            <div class="text-[11px] text-black/55 dark:text-white/55">Total Messages</div>
            <div class="mt-1 text-2xl font-bold text-[#111b21] dark:text-[#e9edef]">
              {(stats.overview.total_messages ?? 0).toLocaleString()}
            </div>
          </div>
          <div class="rounded-xl border border-black/8 p-4 dark:border-white/10">
            <div class="text-[11px] text-black/55 dark:text-white/55">Sent by Me</div>
            <div class="mt-1 text-2xl font-bold text-wa-accent dark:text-wa-accent-dark">
              {(stats.overview.sent_messages ?? 0).toLocaleString()}
            </div>
          </div>
          <div class="rounded-xl border border-black/8 p-4 dark:border-white/10">
            <div class="text-[11px] text-black/55 dark:text-white/55">Starred</div>
            <div class="mt-1 text-2xl font-bold text-amber-500">
              {(stats.overview.starred_messages ?? 0).toLocaleString()}
            </div>
          </div>
          <div class="rounded-xl border border-black/8 p-4 dark:border-white/10">
            <div class="text-[11px] text-black/55 dark:text-white/55">Date Span</div>
            <div class="mt-1 text-sm font-semibold text-[#111b21] dark:text-[#e9edef]">
              {stats.overview.first_timestamp
                ? new Date(stats.overview.first_timestamp).getFullYear()
                : '—'}
              –
              {stats.overview.last_timestamp
                ? new Date(stats.overview.last_timestamp).getFullYear()
                : '—'}
            </div>
          </div>
        </div>

        <!-- Messages by Year -->
        <div class="rounded-xl border border-black/8 p-4 dark:border-white/10">
          <h2 class="mb-3 text-sm font-semibold">Activity by Year</h2>
          <div class="space-y-2">
            {#each stats.byYear as row (row.year)}
              <div class="flex items-center gap-3 text-xs">
                <span class="w-12 shrink-0 font-mono text-black/65 dark:text-white/65">{row.year}</span>
                <div class="h-4 flex-1 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
                  <div
                    class="h-full rounded-full bg-wa-accent dark:bg-wa-accent-dark"
                    style:width="{Math.max(2, (row.count / maxYearCount) * 100)}%"
                  ></div>
                </div>
                <span class="w-20 shrink-0 text-right font-mono text-black/70 dark:text-white/70">
                  {row.count.toLocaleString()}
                </span>
              </div>
            {/each}
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <!-- Top Chats or Top Participants -->
          <div class="rounded-xl border border-black/8 p-4 dark:border-white/10">
            <h2 class="mb-3 text-sm font-semibold">
              {scopeChatId ? 'Top Participants' : 'Most Active Chats'}
            </h2>
            <div class="space-y-2">
              {#if !scopeChatId}
                {#each stats.topChats as c (c.chat_row_id)}
                  <button
                    type="button"
                    onclick={() => selectChat(c.chat_row_id)}
                    class="flex w-full cursor-pointer items-center gap-2 rounded-lg p-1 text-left text-xs hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <span class="w-36 shrink-0 truncate font-medium">{c.name}</span>
                    <div class="h-3 flex-1 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
                      <div
                        class="h-full rounded-full bg-wa-accent/80 dark:bg-wa-accent-dark/80"
                        style:width="{Math.max(3, (c.count / maxChatCount) * 100)}%"
                      ></div>
                    </div>
                    <span class="w-16 shrink-0 text-right font-mono text-black/60 dark:text-white/60">
                      {c.count.toLocaleString()}
                    </span>
                  </button>
                {/each}
              {:else}
                {#each stats.topSenders as s (s.name)}
                  <div class="flex items-center gap-2 p-1 text-xs">
                    <span class="w-36 shrink-0 truncate font-medium">{s.name}</span>
                    <div class="h-3 flex-1 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
                      <div
                        class="h-full rounded-full bg-wa-accent/80 dark:bg-wa-accent-dark/80"
                        style:width="{Math.max(3, (s.count / maxSenderCount) * 100)}%"
                      ></div>
                    </div>
                    <span class="w-16 shrink-0 text-right font-mono text-black/60 dark:text-white/60">
                      {s.count.toLocaleString()}
                    </span>
                  </div>
                {/each}
              {/if}
            </div>
          </div>

          <!-- Breakdown by Type -->
          <div class="rounded-xl border border-black/8 p-4 dark:border-white/10">
            <h2 class="mb-3 text-sm font-semibold">Message Types</h2>
            <div class="space-y-2 text-xs">
              {#each stats.byType.slice(0, 10) as row (row.message_type)}
                <div class="flex items-center justify-between border-b border-black/5 py-1 dark:border-white/5">
                  <span class="text-black/75 dark:text-white/75">{typeLabel(row.message_type)}</span>
                  <span class="font-mono font-medium">{row.count.toLocaleString()}</span>
                </div>
              {/each}
            </div>
          </div>
        </div>
      </div>
    {/if}
  </div>
</section>
