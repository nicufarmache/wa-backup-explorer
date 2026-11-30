<script lang="ts">
  import Name from './Name.svelte';
  import { TYPE } from '../consts';
  import { jumpToMessage } from '../state.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const icons: Record<number, string> = {
    [TYPE.IMAGE]: 'photo_camera',
    [TYPE.VIDEO]: 'videocam',
    [TYPE.VIDEO_NOTE]: 'videocam',
    [TYPE.AUDIO]: 'mic',
    [TYPE.GIF]: 'gif',
    [TYPE.FILE]: 'insert_drive_file',
    [TYPE.STICKER]: 'emoji_emotions',
    [TYPE.LOCATION]: 'location_on',
    [TYPE.LIVE_LOCATION]: 'share_location',
    [TYPE.CONTACT]: 'person',
    [TYPE.MULTI_CONTACT]: 'group',
    [TYPE.POLL]: 'poll',
    [TYPE.EVENT]: 'event',
    [TYPE.VIEW_ONCE_IMAGE]: 'looks_one',
    [TYPE.VIEW_ONCE_VIDEO]: 'looks_one',
    [TYPE.VIEW_ONCE_AUDIO]: 'looks_one',
    [TYPE.CALL]: 'call',
    [TYPE.MISSED_CALL]: 'phone_missed',
    [TYPE.CALL_LOG]: 'call',
  };

  const placeholders: Record<number, string> = {
    [TYPE.IMAGE]: 'Photo',
    [TYPE.VIDEO]: 'Video',
    [TYPE.VIDEO_NOTE]: 'Video note',
    [TYPE.AUDIO]: 'Voice message',
    [TYPE.GIF]: 'GIF',
    [TYPE.FILE]: 'Document',
    [TYPE.STICKER]: 'Sticker',
    [TYPE.LOCATION]: 'Location',
    [TYPE.LIVE_LOCATION]: 'Live location',
    [TYPE.CONTACT]: 'Contact',
    [TYPE.MULTI_CONTACT]: 'Contacts',
    [TYPE.POLL]: 'Poll',
    [TYPE.EVENT]: 'Event',
    [TYPE.VIEW_ONCE_IMAGE]: 'View-once photo',
    [TYPE.VIEW_ONCE_VIDEO]: 'View-once video',
    [TYPE.VIEW_ONCE_AUDIO]: 'View-once audio',
    [TYPE.CALL]: 'Call',
    [TYPE.MISSED_CALL]: 'Missed call',
    [TYPE.CALL_LOG]: 'Call',
  };

  const quoted = $derived(messageData.quoted);
  const icon = $derived(quoted ? (icons[quoted.message_type] ?? null) : null);
  const previewText = $derived.by(() => {
    if (!quoted) return '';
    return (
      quoted.text_data ||
      quoted.place_name ||
      quoted.vcard_name ||
      quoted.media_name ||
      quoted.link_title ||
      placeholders[quoted.message_type] ||
      'Message'
    );
  });
  const name = $derived(quoted ? (quoted.from_me === 1 ? 'Me' : (quoted.name ?? '')) : '');
  const color = $derived(quoted?.color ?? '#008069');
  const src = $derived.by(() => {
    if (!quoted) return null;
    if (
      quoted.file_path &&
      (quoted.message_type === TYPE.IMAGE ||
        quoted.message_type === TYPE.GIF ||
        quoted.message_type === TYPE.STICKER)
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
        {previewText}
      </div>
    </div>
    {#if src}
      <div class="relative w-[50px] shrink-0 overflow-hidden">
        <img
          class="absolute inset-0 h-full w-full object-cover"
          alt={previewText}
          {src}
        />
      </div>
    {/if}
  </button>
{/if}
