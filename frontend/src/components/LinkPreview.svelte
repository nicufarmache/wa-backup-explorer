<script lang="ts">
  import type { MessageLinkPreview } from '../types';

  let { preview, thumbnail = null }: { preview: MessageLinkPreview; thumbnail?: string | null } = $props();

  const hostname = $derived.by(() => {
    if (!preview.url) return '';
    try {
      return new URL(preview.url).hostname.replace(/^www\./, '');
    } catch {
      return preview.url;
    }
  });
</script>

<a
  href={preview.url || '#'}
  target="_blank"
  rel="noreferrer"
  class="mx-1.5 mt-1.5 mb-0.5 flex overflow-hidden rounded-md bg-black/5 text-left text-inherit no-underline transition-colors hover:bg-black/10 dark:bg-black/25 dark:hover:bg-black/35"
>
  {#if thumbnail}
    <div class="w-16 shrink-0 overflow-hidden bg-black/10">
      <img
        src="data:image/jpeg;base64,{thumbnail}"
        alt={preview.title ?? 'Link preview'}
        class="h-full w-full object-cover"
      />
    </div>
  {/if}
  <div class="min-w-0 flex-1 px-2.5 py-1.5">
    {#if preview.title}
      <div class="line-clamp-2 text-xs font-semibold leading-snug text-[#111b21] dark:text-[#e9edef]">
        {preview.title}
      </div>
    {/if}
    {#if preview.description}
      <div class="mt-0.5 line-clamp-2 text-[11px] leading-snug text-black/60 dark:text-white/65">
        {preview.description}
      </div>
    {/if}
    {#if hostname}
      <div class="mt-0.5 truncate text-[10.5px] text-black/45 dark:text-white/45">{hostname}</div>
    {/if}
  </div>
</a>
