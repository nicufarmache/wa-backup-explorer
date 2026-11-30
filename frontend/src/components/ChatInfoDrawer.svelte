<script lang="ts">
  import { jumpToMessage } from '../state.svelte';
  import { getInitials } from '../utils/messages';
  import type { ChatInfoResponse, ChatItem } from '../types';

  let {
    chat,
    info,
    loading = false,
    onClose,
  }: {
    chat: ChatItem;
    info: ChatInfoResponse | null;
    loading?: boolean;
    onClose: () => void;
  } = $props();

  const formatEphemeral = (secs: number) => {
    if (!secs) return 'Off';
    if (secs === 86400) return '24 hours';
    if (secs === 604800) return '7 days';
    if (secs === 7776000) return '90 days';
    return `${Math.round(secs / 3600)} hours`;
  };

  const formatDate = (ts: number | null) =>
    ts ? Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(ts) : '';
</script>

<div class="flex h-full flex-col bg-white dark:bg-[#111b21]">
  <header class="flex h-14 shrink-0 items-center justify-between border-b border-black/10 px-4 dark:border-white/10">
    <h3 class="text-sm font-semibold text-[#111b21] dark:text-[#e9edef]">
      {chat.isChat ? 'Group Info' : 'Chat Info'}
    </h3>
    <button
      type="button"
      onclick={onClose}
      aria-label="Close info panel"
      class="cursor-pointer rounded-lg p-1 text-black/55 hover:bg-black/6 dark:text-white/60 dark:hover:bg-white/10"
    >
      <span class="material-icons !text-[18px]">close</span>
    </button>
  </header>

  <div class="flex-1 overflow-y-auto p-4 space-y-5">
    <!-- Chat Summary -->
    <div class="flex flex-col items-center text-center">
      <div
        class="flex h-16 w-16 items-center justify-center rounded-full text-lg font-bold text-white shadow-sm"
        style:background-color={chat.color}
      >
        {chat.initials}
      </div>
      <h4 class="mt-2.5 text-base font-semibold text-[#111b21] dark:text-[#e9edef]">{chat.name}</h4>
      <div class="mt-1 flex flex-wrap justify-center gap-1.5 text-[11px]">
        <span class="rounded-full bg-black/6 px-2 py-0.5 capitalize text-black/65 dark:bg-white/10 dark:text-white/70">
          {chat.chatKind}
        </span>
        {#if info?.chat.ephemeral_expiration}
          <span class="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-amber-700 dark:text-amber-300">
            <span class="material-icons !text-[12px]">timer</span>
            Disappearing: {formatEphemeral(info.chat.ephemeral_expiration)}
          </span>
        {/if}
        {#each chat.labels as lbl (lbl.id)}
          <span class="rounded-full bg-wa-accent/15 px-2 py-0.5 text-wa-accent dark:bg-wa-accent-dark/20 dark:text-wa-accent-dark">
            {lbl.name}
          </span>
        {/each}
      </div>
      {#if info?.chat.created_timestamp}
        <p class="mt-1.5 text-[11px] text-black/50 dark:text-white/50">
          Created {formatDate(info.chat.created_timestamp)}
        </p>
      {/if}
    </div>

    {#if loading}
      <div class="py-6 text-center text-xs text-black/50 dark:text-white/50">Loading details...</div>
    {:else if info}
      <!-- Pinned Messages -->
      {#if info.pinnedMessages.length > 0}
        <section>
          <h5 class="mb-2 flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-black/50 dark:text-white/50">
            <span class="material-icons !text-[14px]">push_pin</span>
            Pinned Messages ({info.pinnedMessages.length})
          </h5>
          <div class="space-y-1.5">
            {#each info.pinnedMessages as pm (pm._id)}
              <button
                type="button"
                onclick={() => jumpToMessage({ chatId: chat.id, messageId: pm._id })}
                class="block w-full cursor-pointer rounded-lg border border-black/8 bg-black/3 p-2.5 text-left transition-colors hover:bg-black/6 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
              >
                <div class="flex items-center justify-between text-[11px] text-black/55 dark:text-white/55">
                  <span class="font-medium text-wa-accent dark:text-wa-accent-dark">{pm.sender_name}</span>
                  <span>{formatDate(pm.timestamp)}</span>
                </div>
                <div class="mt-0.5 line-clamp-2 text-xs text-[#111b21] dark:text-[#e9edef]">
                  {pm.text_data || 'Pinned media message'}
                </div>
              </button>
            {/each}
          </div>
        </section>
      {/if}

      <!-- Group Participants -->
      {#if info.participants.length > 0}
        <section>
          <h5 class="mb-2 text-xs font-semibold uppercase tracking-wider text-black/50 dark:text-white/50">
            Participants ({info.participants.length})
          </h5>
          <ul class="m-0 list-none space-y-1.5 p-0">
            {#each info.participants as p (p.jid_row_id)}
              <li class="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-black/4 dark:hover:bg-white/5">
                <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/8 text-[11px] font-semibold text-black/70 dark:bg-white/10 dark:text-white/80">
                  {getInitials(p.name)}
                </span>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="truncate text-xs font-medium text-[#111b21] dark:text-[#e9edef]">
                      {p.name}
                    </span>
                    {#if p.role !== 'member'}
                      <span class="shrink-0 rounded bg-wa-accent/15 px-1.5 py-0.5 text-[10px] font-medium capitalize text-wa-accent dark:bg-wa-accent-dark/20 dark:text-wa-accent-dark">
                        {p.role}
                      </span>
                    {/if}
                  </div>
                  {#if p.user && p.name !== `+${p.user}`}
                    <div class="truncate font-mono text-[10.5px] text-black/45 dark:text-white/45">
                      +{p.user}
                    </div>
                  {/if}
                </div>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      <!-- Past Participants -->
      {#if info.pastParticipants.length > 0}
        <section>
          <h5 class="mb-2 text-xs font-semibold uppercase tracking-wider text-black/50 dark:text-white/50">
            Past Participants ({info.pastParticipants.length})
          </h5>
          <ul class="m-0 list-none space-y-1 p-0 text-xs text-black/60 dark:text-white/60">
            {#each info.pastParticipants as pp}
              <li class="flex items-center justify-between gap-2 px-2 py-1">
                <span class="truncate">{pp.name}</span>
                {#if pp.timestamp}
                  <span class="shrink-0 text-[10.5px] opacity-70">{formatDate(pp.timestamp)}</span>
                {/if}
              </li>
            {/each}
          </ul>
        </section>
      {/if}
    {/if}
  </div>
</div>
