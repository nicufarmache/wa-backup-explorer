<script lang="ts">
  import Caption from '../components/Caption.svelte';
  import { openLightbox } from '../state.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const handleOpen = () => {
    openLightbox(
      [
        {
          _id: messageData._id,
          chat_row_id: messageData.chat_row_id,
          chat_name: '',
          from_me: messageData.from_me,
          sender_name: messageData.isSent ? 'Me' : (messageData.name ?? ''),
          timestamp: messageData.timestamp,
          message_type: messageData.message_type,
          text_data: messageData.text_data,
          starred: messageData.starred,
          file_path: messageData.file_path,
          width: messageData.width,
          height: messageData.height,
          media_name: messageData.media_name ?? null,
          mime_type: messageData.mime_type ?? null,
          file_size: messageData.file_size ?? null,
        },
      ],
      0,
    );
  };
</script>

<div class="relative p-1 text-[13.5px] break-words">
  <button
    type="button"
    onclick={handleOpen}
    class="block w-full cursor-pointer overflow-hidden rounded border-0 bg-transparent p-0"
  >
    <img
      class="block max-h-[380px] w-full min-w-[200px] rounded object-cover transition-opacity hover:opacity-95"
      src="/files/WhatsApp/{messageData.file_path}"
      alt={messageData.media_caption ?? messageData.text_data ?? 'Image'}
      loading="lazy"
    />
  </button>
  <Caption {messageData} />
</div>
