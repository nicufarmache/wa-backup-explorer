<script lang="ts">
  let {
    activeDays,
    onSelectDate,
    onClose,
  }: {
    activeDays: string[];
    onSelectDate: (isoDate: string) => void;
    onClose: () => void;
  } = $props();

  const daySet = $derived(new Set(activeDays));

  // Start on the most recent active month (or today)
  const initialDate = $derived.by(() => {
    if (activeDays.length > 0) {
      const [y, m] = activeDays[0].split('-').map(Number);
      return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  let viewYear = $state(new Date().getFullYear());
  let viewMonth = $state(new Date().getMonth());

  $effect(() => {
    viewYear = initialDate.year;
    viewMonth = initialDate.month;
  });

  const years = $derived.by(() => {
    const set = new Set<number>();
    for (const d of activeDays) {
      set.add(Number(d.slice(0, 4)));
    }
    return Array.from(set).sort((a, b) => b - a);
  });

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const calendarCells = $derived.by(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: ({ day: number; iso: string; active: boolean } | null)[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso, active: daySet.has(iso) });
    }
    return cells;
  });

  const prevMonth = () => {
    if (viewMonth === 0) {
      viewMonth = 11;
      viewYear -= 1;
    } else {
      viewMonth -= 1;
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      viewMonth = 0;
      viewYear += 1;
    } else {
      viewMonth += 1;
    }
  };
</script>

<div
  role="dialog"
  aria-modal="true"
  aria-label="Jump to date"
  tabindex="-1"
  class="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4"
  onclick={(e) => {
    if (e.target === e.currentTarget) onClose();
  }}
  onkeydown={(e) => {
    if (e.key === 'Escape') onClose();
  }}
>
  <div
    class="w-full max-w-[330px] rounded-xl border border-black/10 bg-wa-sidebar p-4 shadow-2xl dark:border-white/10 dark:bg-wa-sidebar-dark"
  >
    <div class="mb-3 flex items-center justify-between">
      <h3 class="text-sm font-semibold text-[#111b21] dark:text-[#e9edef]">Jump to Date</h3>
      <button
        type="button"
        onclick={onClose}
        class="cursor-pointer rounded-full p-1 text-black/50 hover:bg-black/5 dark:text-white/50 dark:hover:bg-white/10"
        aria-label="Close calendar"
      >
        <span class="material-icons !text-[18px]">close</span>
      </button>
    </div>

    <!-- Month / Year Controls -->
    <div class="mb-3 flex items-center justify-between gap-2">
      <button
        type="button"
        onclick={prevMonth}
        class="cursor-pointer rounded-lg p-1 hover:bg-black/5 dark:hover:bg-white/10"
        aria-label="Previous month"
      >
        <span class="material-icons !text-[18px]">chevron_left</span>
      </button>

      <div class="flex items-center gap-1.5 text-xs font-medium">
        <select
          bind:value={viewMonth}
          class="rounded-md border border-black/10 bg-transparent px-1.5 py-1 dark:border-white/15 dark:bg-[#202c33]"
        >
          {#each monthNames as name, idx}
            <option value={idx}>{name}</option>
          {/each}
        </select>
        <select
          bind:value={viewYear}
          class="rounded-md border border-black/10 bg-transparent px-1.5 py-1 dark:border-white/15 dark:bg-[#202c33]"
        >
          {#each years.length > 0 ? years : [viewYear] as y}
            <option value={y}>{y}</option>
          {/each}
        </select>
      </div>

      <button
        type="button"
        onclick={nextMonth}
        class="cursor-pointer rounded-lg p-1 hover:bg-black/5 dark:hover:bg-white/10"
        aria-label="Next month"
      >
        <span class="material-icons !text-[18px]">chevron_right</span>
      </button>
    </div>

    <!-- Weekday Headers -->
    <div class="mb-1 grid grid-cols-7 text-center text-[10.5px] font-medium text-black/45 dark:text-white/45">
      {#each ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as wd}
        <div class="py-1">{wd}</div>
      {/each}
    </div>

    <!-- Day Grid -->
    <div class="grid grid-cols-7 gap-1 text-center text-xs">
      {#each calendarCells as cell}
        {#if cell === null}
          <div></div>
        {:else}
          <button
            type="button"
            disabled={!cell.active}
            onclick={() => {
              onSelectDate(cell.iso);
              onClose();
            }}
            class="flex h-8 w-8 items-center justify-center rounded-full text-xs transition-colors {cell.active
              ? 'cursor-pointer bg-wa-accent/15 font-semibold text-wa-accent hover:bg-wa-accent hover:text-white dark:bg-wa-accent-dark/25 dark:text-wa-accent-dark dark:hover:bg-wa-accent-dark dark:hover:text-[#111b21]'
              : 'cursor-default text-black/25 dark:text-white/20'}"
          >
            {cell.day}
          </button>
        {/if}
      {/each}
    </div>

    <div class="mt-3 text-center text-[11px] text-black/50 dark:text-white/50">
      Highlighted days have messages ({activeDays.length.toLocaleString()} active days total)
    </div>
  </div>
</div>
