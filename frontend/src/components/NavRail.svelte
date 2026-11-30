<script lang="ts">
  import { appState, cycleTheme } from '../state.svelte';
  import type { NavSection } from '../types';

  const navItems: { id: NavSection; icon: string; label: string; shortcut?: string }[] = [
    { id: 'chats', icon: 'chat', label: 'Chats' },
    { id: 'calls', icon: 'call', label: 'Calls' },
    { id: 'statuses', icon: 'donut_large', label: 'Statuses' },
    { id: 'search', icon: 'search', label: 'Global Search', shortcut: '⌘K' },
    { id: 'media', icon: 'photo_library', label: 'Media Vault' },
    { id: 'starred', icon: 'star', label: 'Starred Messages' },
    { id: 'memories', icon: 'history', label: 'On This Day' },
    { id: 'stats', icon: 'bar_chart', label: 'Archive Stats' },
  ];

  const themeIcon = $derived(
    appState.theme === 'dark'
      ? 'dark_mode'
      : appState.theme === 'light'
        ? 'light_mode'
        : 'contrast',
  );

  const themeLabel = $derived(
    appState.theme === 'dark'
      ? 'Theme: Dark'
      : appState.theme === 'light'
        ? 'Theme: Light'
        : 'Theme: System',
  );
</script>

<nav
  aria-label="Archive navigation"
  class="flex h-screen w-14 shrink-0 flex-col items-center justify-between border-r border-black/10 bg-wa-rail py-3 dark:border-white/10 dark:bg-wa-rail-dark"
>
  <div class="flex flex-col items-center gap-1.5">
    <div
      class="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-wa-accent text-sm font-bold text-white shadow-sm dark:bg-wa-accent-dark"
      title="WhatsApp Backup Explorer"
    >
      W
    </div>

    {#each navItems as item (item.id)}
      {@const active = appState.activeNav === item.id}
      <button
        type="button"
        onclick={() => (appState.activeNav = item.id)}
        title={item.shortcut ? `${item.label} (${item.shortcut})` : item.label}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
        class="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition-colors {active
          ? 'bg-wa-accent/15 text-wa-accent dark:bg-wa-accent-dark/20 dark:text-wa-accent-dark'
          : 'text-black/60 hover:bg-black/5 hover:text-black/85 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white'}"
      >
        <span class="material-icons !text-[21px]">{item.icon}</span>
      </button>
    {/each}
  </div>

  <div class="flex flex-col items-center gap-1.5">
    <button
      type="button"
      onclick={cycleTheme}
      title={`${themeLabel} (click to switch)`}
      aria-label={themeLabel}
      class="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-black/60 transition-colors hover:bg-black/5 hover:text-black/85 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
    >
      <span class="material-icons !text-[21px]">{themeIcon}</span>
    </button>
  </div>
</nav>
