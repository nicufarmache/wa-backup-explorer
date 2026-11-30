<script lang="ts">
  import Name from './Name.svelte';
  import { TYPE } from '../consts';
  import { jumpToMessage } from '../state.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const icons: Record<number, string> = {
    [TYPE.IMAGE]: 'photo_camera',
    [TYPE.VIDEO]: 'videocam',
    [TYPE.AUDIO]: 'mic',
    [TYPE.GIF]: 'gif',
    [TYPE.FILE]: 'insert_drive_file',
  };

  const placeholders: Record<number, string> = {
    [TYPE.IMAGE]: 'Photo',
    [TYPE.VIDEO]: 'Video',
    [TYPE.AUDIO]: 'Audio',
    [TYPE.GIF]: 'GIF',
    [TYPE.FILE]: 'Document',
  };

  const quoted = $derived(messageData.quoted);
  const icon = $derived(quoted ? (icons[quoted.message_type] ?? null) : null);
  const placeholder = $derived(quoted ? (placeholders[quoted.message_type] ?? null) : null);
  const name = $derived(quoted ? (quoted.from_me === 1 ? 'Me' : (quoted.name ?? '')) : '');
  const color = $derived(quoted?.color ?? '#008069');
  const src = $derived.by(() => {
    if (!quoted) return null;
    if (
      quoted.file_path &&
      (quoted.message_type === TYPE.IMAGE || quoted.message_type === TYPE.GIF)
    ) {
      return `/files/WhatsApp/${quoted.file_path}`;
    }
    return quoted.thumbnail ? `data:image/jpeg;base64,${quoted.thumbnail}` : null;
  });

  const handleClick = () => {
    if (!quoted?.key_id) return;
    const target = document.querySelector(`[data-key-id="${CSS.escape(quoted.key_id)}"]`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.classList.remove('bubble-animate');
      void (target as HTMLElement).offsetWidth;
      target.classList.add('bubble-animate');
    } else {
      // Load the quoted message from history via backend!
      jumpToMessage({
        chatId: messageData.chat_row_id,
        keyId: quoted.key_id,
      });
    }
  };
</script>

{#if quoted}
  <button
    type="button"
    onclick={handleClick}
    class="relative mx-1.5 mt-1.5 mb-0.5 flex cursor-pointer flex-row overflow-hidden rounded-md border-0 bg-black/5 p-0 text-left transition-colors hover:bg-black/10 dark:bg-black/20 dark:hover:bg-black/30"
  >
    <span class="w-1 shrink-0" style:background-color={color}></span>
    <div class="min-w-0 flex-1">
      <Name {color}>{name}</Name>
      <div
        class="mx-2 my-1 line-clamp-3 text-xs leading-[1.3] break-words whitespace-pre-line text-black/70 dark:text-white/75"
      >
        {#if icon}
          <i class="material-icons mr-0.5 align-bottom !text-[14px] !leading-none">{icon}</i>
        {/if}
        {quoted.text_data ?? placeholder}
      </div>
    </div>
    {#if src}
      <div class="relative w-[50px] shrink-0 overflow-hidden">
        <img
          class="absolute inset-0 h-full w-full object-cover"
          alt={quoted.text_data ?? placeholder ?? ''}
          {src}
        />
      </div>
    {/if}
  </button>
{/if}
