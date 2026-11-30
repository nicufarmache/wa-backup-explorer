<script lang="ts">
  import type { MessageReaction } from '../types';

  let { reactions, isSent = false }: { reactions: MessageReaction[]; isSent?: boolean } = $props();

  const grouped = $derived.by(() => {
    const map = new Map<string, { emoji: string; senders: string[] }>();
    for (const r of reactions) {
      if (!r.emoji) continue;
      if (!map.has(r.emoji)) map.set(r.emoji, { emoji: r.emoji, senders: [] });
      map.get(r.emoji)!.senders.push(r.sender_name);
    }
    return Array.from(map.values());
  });
</script>

{#if grouped.length > 0}
  <div class="relative z-10 -mt-2 mb-2 flex flex-wrap gap-1 px-2 {isSent ? 'justify-end' : 'justify-start'}">
    {#each grouped as g (g.emoji)}
      <span
        title={g.senders.join(', ')}
        class="inline-flex items-center gap-0.5 rounded-full border border-black/8 bg-white px-1.5 py-0.5 text-[12px] leading-none shadow-sm dark:border-white/10 dark:bg-[#202c33]"
      >
        <span>{g.emoji}</span>
        {#if g.senders.length > 1}
          <span class="text-[10px] font-medium text-black/60 dark:text-white/65">
            {g.senders.length}
          </span>
        {/if}
      </span>
    {/each}
  </div>
{/if}
