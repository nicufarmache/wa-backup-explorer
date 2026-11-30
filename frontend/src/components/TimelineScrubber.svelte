<script lang="ts">
  import type { TimelineMonth } from '../types';

  let {
    months,
    activeMonth,
    onJumpMonth,
  }: {
    months: TimelineMonth[];
    activeMonth: string | null;
    onJumpMonth: (month: TimelineMonth) => void;
  } = $props();

  const maxCount = $derived(
    months.reduce((max, m) => (m.count > max ? m.count : max), 1),
  );

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const formatLabel = (monthStr: string, index: number): { label: string; isYear: boolean } => {
    const [year, m] = monthStr.split('-');
    const prevYear = index > 0 ? months[index - 1].month.split('-')[0] : null;
    if (year !== prevYear) {
      return { label: year, isYear: true };
    }
    const idx = Number(m) - 1;
    return { label: monthNames[idx] ?? m, isYear: false };
  };
</script>

{#if months.length > 0}
  <aside
    aria-label="Chat timeline"
    class="hidden w-[84px] shrink-0 flex-col border-l border-black/10 bg-wa-sidebar/95 py-2 sm:flex dark:border-white/10 dark:bg-wa-sidebar-dark/95"
  >
    <div
      class="px-2 pb-1.5 text-center text-[10px] font-semibold tracking-wider text-black/45 uppercase dark:text-white/45"
    >
      Timeline
    </div>

    <div class="flex-1 space-y-0.5 overflow-y-auto px-1.5">
      {#each months as item, idx (item.month)}
        {@const info = formatLabel(item.month, idx)}
        {@const isActive = activeMonth === item.month}
        {@const barWidth = Math.max(6, Math.round((item.count / maxCount) * 26))}
        <button
          type="button"
          onclick={() => onJumpMonth(item)}
          title="{item.month}: {item.count.toLocaleString()} messages"
          class="flex w-full cursor-pointer items-center justify-between gap-1 rounded px-1.5 py-0.5 text-[10.5px] transition-colors {isActive
            ? 'bg-wa-accent/15 font-semibold text-wa-accent dark:bg-wa-accent-dark/20 dark:text-wa-accent-dark'
            : info.isYear
              ? 'font-semibold text-black/75 hover:bg-black/5 dark:text-white/80 dark:hover:bg-white/10'
              : 'text-black/50 hover:bg-black/5 dark:text-white/50 dark:hover:bg-white/10'}"
        >
          <span>{info.label}</span>
          <span
            class="h-1.5 shrink-0 rounded-full {isActive
              ? 'bg-wa-accent dark:bg-wa-accent-dark'
              : 'bg-black/25 dark:bg-white/25'}"
            style:width="{barWidth}px"
          ></span>
        </button>
      {/each}
    </div>
  </aside>
{/if}
