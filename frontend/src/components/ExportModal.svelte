<script lang="ts">
  let {
    chatId,
    chatName,
    onClose,
  }: {
    chatId: number;
    chatName: string;
    onClose: () => void;
  } = $props();

  let format = $state<'html' | 'md' | 'json'>('html');
  let fromDate = $state('');
  let toDate = $state('');

  const exportUrl = $derived.by(() => {
    const params = new URLSearchParams({ format });
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);
    return `/v1/chats/${chatId}/export?${params.toString()}`;
  });
</script>

<div
  role="dialog"
  aria-modal="true"
  aria-label="Export chat archive"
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
    class="w-full max-w-md rounded-xl border border-black/10 bg-wa-sidebar p-5 shadow-2xl dark:border-white/10 dark:bg-wa-sidebar-dark"
  >
    <div class="mb-4 flex items-center justify-between">
      <div>
        <h3 class="text-sm font-semibold text-[#111b21] dark:text-[#e9edef]">Export Chat Archive</h3>
        <p class="text-xs text-black/55 dark:text-white/55">{chatName}</p>
      </div>
      <button
        type="button"
        onclick={onClose}
        class="cursor-pointer rounded-full p-1 text-black/50 hover:bg-black/5 dark:text-white/50 dark:hover:bg-white/10"
        aria-label="Close export modal"
      >
        <span class="material-icons !text-[18px]">close</span>
      </button>
    </div>

    <div class="space-y-4 text-xs">
      <div>
        <div class="mb-1.5 font-medium text-black/70 dark:text-white/75">Format</div>
        <div class="grid grid-cols-3 gap-2">
          {#each [
            { id: 'html', label: 'HTML (Styled)' },
            { id: 'md', label: 'Markdown' },
            { id: 'json', label: 'JSON' },
          ] as opt (opt.id)}
            <button
              type="button"
              onclick={() => (format = opt.id as typeof format)}
              class="cursor-pointer rounded-lg border px-3 py-2 font-medium transition-colors {format ===
              opt.id
                ? 'border-wa-accent bg-wa-accent/15 text-wa-accent dark:border-wa-accent-dark dark:bg-wa-accent-dark/20 dark:text-wa-accent-dark'
                : 'border-black/10 text-black/70 hover:bg-black/5 dark:border-white/15 dark:text-white/70 dark:hover:bg-white/10'}"
            >
              {opt.label}
            </button>
          {/each}
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <label class="block">
          <span class="mb-1 block font-medium text-black/70 dark:text-white/75">From date (optional)</span>
          <input
            type="date"
            bind:value={fromDate}
            class="w-full rounded-lg border border-black/15 bg-transparent px-2.5 py-1.5 dark:border-white/15"
          />
        </label>
        <label class="block">
          <span class="mb-1 block font-medium text-black/70 dark:text-white/75">To date (optional)</span>
          <input
            type="date"
            bind:value={toDate}
            class="w-full rounded-lg border border-black/15 bg-transparent px-2.5 py-1.5 dark:border-white/15"
          />
        </label>
      </div>

      <div class="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onclick={onClose}
          class="cursor-pointer rounded-lg px-3.5 py-2 font-medium text-black/65 hover:bg-black/5 dark:text-white/65 dark:hover:bg-white/10"
        >
          Cancel
        </button>
        <a
          href={exportUrl}
          download
          onclick={onClose}
          class="inline-flex items-center gap-1.5 rounded-lg bg-wa-accent px-4 py-2 font-medium text-white no-underline hover:opacity-90 dark:bg-wa-accent-dark dark:text-[#111b21]"
        >
          <span class="material-icons !text-[16px]">download</span>
          Download
        </a>
      </div>
    </div>
  </div>
</div>
