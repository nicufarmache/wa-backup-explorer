<script lang="ts">
  import Time from '../components/Time.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const formatBytes = (bytes: number | null | undefined) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };
</script>

<div class="p-2 text-[13.5px] break-words">
  {#if messageData.file_path}
    <a
      href="/files/WhatsApp/{messageData.file_path}"
      target="_blank"
      rel="noreferrer"
      class="flex items-center gap-2.5 rounded-md bg-black/5 px-3 py-2 text-inherit no-underline transition-colors hover:bg-black/10 dark:bg-black/20 dark:hover:bg-black/30"
    >
      <span class="material-icons text-wa-accent dark:text-wa-accent-dark">description</span>
      <span class="min-w-0 flex-1">
        <span class="block truncate font-medium">
          {messageData.media_name ?? messageData.text_data ?? messageData.file_path.split('/').pop()}
        </span>
        {#if messageData.file_size || messageData.mime_type}
          <span class="block text-[11px] text-black/55 dark:text-white/55">
            {formatBytes(messageData.file_size)}
            {messageData.mime_type ? ` · ${messageData.mime_type}` : ''}
          </span>
        {/if}
      </span>
      <span class="material-icons !text-[18px] text-black/50 dark:text-white/50">download</span>
    </a>
  {:else}
    <div class="text-xs italic opacity-60">Document unavailable</div>
  {/if}
  <div class="mt-1 overflow-hidden">
    <Time {messageData} />
  </div>
</div>
