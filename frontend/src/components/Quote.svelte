<script lang="ts">
  import Name from './Name.svelte';
  import { TYPE } from '../consts';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const icons: Record<number, string> = {
    [TYPE.IMAGE]: 'photo_camera',
    [TYPE.VIDEO]: 'videocam',
    [TYPE.AUDIO]: 'mic',
    [TYPE.GIF]: 'gif',
  };

  const placeholders: Record<number, string> = {
    [TYPE.IMAGE]: 'Photo',
    [TYPE.VIDEO]: 'Video',
    [TYPE.AUDIO]: 'Audio',
    [TYPE.GIF]: 'GIF',
  };

  const quoted = $derived(messageData.quoted);
  const icon = $derived(quoted ? (icons[quoted.message_type] ?? null) : null);
  const placeholder = $derived(quoted ? (placeholders[quoted.message_type] ?? null) : null);
  const name = $derived(quoted ? (quoted.from_me === 1 ? 'Me' : (quoted.name ?? '')) : '');
  const color = $derived(quoted?.color ?? '#777777');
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
    const target = document.getElementById(quoted.key_id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.classList.add('bubble-animate');
      setTimeout(() => {
        target.classList.remove('bubble-animate');
      }, 2000);
    }
  };
</script>

{#if quoted}
  <button
    type="button"
    onclick={handleClick}
    class="relative mx-1 my-0.5 flex cursor-pointer flex-row overflow-hidden rounded-lg border-0 bg-neutral-500/10 p-0 text-left"
  >
    <span class="w-1 shrink-0" style:background-color={color}></span>
    <div class="min-w-0 flex-1">
      <Name {color}>{name}</Name>
      <div
        class="mx-2 my-[5px] line-clamp-3 text-[0.9em] leading-[1.2] break-words whitespace-pre-line"
      >
        {#if icon}
          <i class="material-icons align-bottom !text-[1.1em] !leading-none">{icon}</i>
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
