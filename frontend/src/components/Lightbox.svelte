<script lang="ts">
  import { appState, closeLightbox, jumpToMessage } from '../state.svelte';
  import { TYPE } from '../consts';

  const currentItem = $derived(
    appState.lightbox ? appState.lightbox.items[appState.lightbox.index] ?? null : null,
  );
  const canPrev = $derived(appState.lightbox ? appState.lightbox.index > 0 : false);
  const canNext = $derived(
    appState.lightbox ? appState.lightbox.index < appState.lightbox.items.length - 1 : false,
  );

  const prev = () => {
    if (appState.lightbox && canPrev) {
      appState.lightbox.index -= 1;
    }
  };

  const next = () => {
    if (appState.lightbox && canNext) {
      appState.lightbox.index += 1;
    }
  };

  const showInChat = () => {
    if (!currentItem) return;
    const { chat_row_id, _id } = currentItem;
    closeLightbox();
    jumpToMessage({ chatId: chat_row_id, messageId: _id });
  };

  const handleKeydown = (e: KeyboardEvent) => {
    if (!appState.lightbox) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') prev();
    else if (e.key === 'ArrowRight') next();
  };
</script>

<svelte:window onkeydown={handleKeydown} />

{#if appState.lightbox && currentItem}
  <div
    role="dialog"
    aria-modal="true"
    aria-label="Media viewer"
    tabindex="-1"
    class="fixed inset-0 z-50 flex flex-col bg-black/92 text-white"
    onclick={(e) => {
      if (e.target === e.currentTarget) closeLightbox();
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape') closeLightbox();
    }}
  >
    <!-- Top Bar -->
    <div class="flex h-14 shrink-0 items-center justify-between px-4">
      <div class="min-w-0">
        <div class="truncate text-sm font-medium">
          {currentItem.sender_name || 'Media'}
          {#if currentItem.chat_name}
            <span class="text-white/50"> in {currentItem.chat_name}</span>
          {/if}
        </div>
        <div class="text-xs text-white/60">
          {new Date(currentItem.timestamp).toLocaleString()}
          {#if appState.lightbox.items.length > 1}
            · {appState.lightbox.index + 1} / {appState.lightbox.items.length}
          {/if}
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          onclick={showInChat}
          class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
        >
          <span class="material-icons !text-[16px]">chat</span>
          Show in chat
        </button>
        {#if currentItem.file_path}
          <a
            href="/files/WhatsApp/{currentItem.file_path}"
            download
            class="flex h-9 w-9 items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white"
            title="Download file"
            aria-label="Download"
          >
            <span class="material-icons !text-[20px]">download</span>
          </a>
        {/if}
        <button
          type="button"
          onclick={closeLightbox}
          class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white"
          aria-label="Close viewer"
        >
          <span class="material-icons !text-[22px]">close</span>
        </button>
      </div>
    </div>

    <!-- Main Media Area -->
    <div class="relative flex min-h-0 flex-1 items-center justify-center px-14 py-4">
      {#if canPrev}
        <button
          type="button"
          onclick={(e) => {
            e.stopPropagation();
            prev();
          }}
          class="absolute left-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25"
          aria-label="Previous media"
        >
          <span class="material-icons">chevron_left</span>
        </button>
      {/if}

      <div class="flex max-h-full max-w-full items-center justify-center">
        {#if currentItem.message_type === TYPE.VIDEO || currentItem.message_type === TYPE.GIF}
          <!-- svelte-ignore a11y_media_has_caption -->
          <video
            class="max-h-[78vh] max-w-[85vw] rounded shadow-2xl"
            controls
            autoplay
            loop={currentItem.message_type === TYPE.GIF}
            src="/files/WhatsApp/{currentItem.file_path}"
          ></video>
        {:else}
          <img
            class="max-h-[78vh] max-w-[85vw] rounded object-contain shadow-2xl"
            src="/files/WhatsApp/{currentItem.file_path}"
            alt={currentItem.text_data ?? 'Media'}
          />
        {/if}
      </div>

      {#if canNext}
        <button
          type="button"
          onclick={(e) => {
            e.stopPropagation();
            next();
          }}
          class="absolute right-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25"
          aria-label="Next media"
        >
          <span class="material-icons">chevron_right</span>
        </button>
      {/if}
    </div>

    <!-- Caption -->
    {#if currentItem.text_data}
      <div class="shrink-0 bg-black/50 px-6 py-3 text-center text-sm text-white/90">
        {currentItem.text_data}
      </div>
    {/if}
  </div>
{/if}
