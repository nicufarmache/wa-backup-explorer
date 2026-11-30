<script lang="ts">
  import type { Snippet } from 'svelte';

  let { color, children }: { color?: string; children?: Snippet } = $props();
</script>

<div style:color={color} class="px-2 pt-[3px] text-[0.8em] leading-[1.6]">
  {@render children?.()}
</div>
