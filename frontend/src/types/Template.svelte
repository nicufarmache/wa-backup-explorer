<script lang="ts">
  import Time from '../components/Time.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const tpl = $derived(messageData.template);
  const body = $derived(tpl?.content || messageData.text_data || messageData.media_caption || '');
  const isImage = $derived(
    Boolean(messageData.file_path && messageData.mime_type?.startsWith('image/')),
  );
  const isVideo = $derived(
    Boolean(messageData.file_path && messageData.mime_type?.startsWith('video/')),
  );
</script>

<div class="min-w-[220px] max-w-[360px] p-1.5 text-[13.5px]">
  {#if isImage && messageData.file_path}
    <img
      class="mb-1.5 max-h-[280px] w-full rounded object-cover"
      src="/files/WhatsApp/{messageData.file_path}"
      alt="Template media"
      loading="lazy"
    />
  {:else if isVideo && messageData.file_path}
    <!-- svelte-ignore a11y_media_has_caption -->
    <video
      class="mb-1.5 max-h-[280px] w-full rounded bg-black"
      controls
      src="/files/WhatsApp/{messageData.file_path}"
    ></video>
  {/if}

  {#if body}
    <div class="px-1.5 leading-[1.35] break-words whitespace-pre-line">{body}</div>
  {:else}
    <div class="px-1.5 text-xs italic opacity-60">Interactive message</div>
  {/if}

  {#if tpl?.footer}
    <div class="mt-1 px-1.5 text-[11px] text-black/50 dark:text-white/50">{tpl.footer}</div>
  {/if}

  {#if tpl && tpl.buttons.length > 0}
    <div class="mt-2 divide-y divide-black/8 border-t border-black/8 dark:divide-white/10 dark:border-white/10">
      {#each tpl.buttons as btn, idx (idx)}
        <div class="py-1.5 text-center text-xs font-medium text-[#027eb5] dark:text-[#53bdeb]">
          {btn.text}
        </div>
      {/each}
    </div>
  {/if}

  <div class="mt-1 flow-root px-1">
    <Time {messageData} />
  </div>
</div>
