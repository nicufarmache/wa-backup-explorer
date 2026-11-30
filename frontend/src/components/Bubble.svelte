<script lang="ts">
  import type { Snippet } from 'svelte';
  import { TYPE } from '../consts';
  import type { MessageData } from '../types';

  let {
    messageData,
    children,
    outside,
  }: {
    messageData: MessageData;
    children?: Snippet;
    outside?: Snippet;
  } = $props();

  let showDebug = $state(false);

  const narrowTypes: number[] = [TYPE.IMAGE, TYPE.GIF, TYPE.VIDEO, TYPE.AUDIO];

  const isNarrow = $derived(
    narrowTypes.includes(messageData.media_wa_type ?? messageData.message_type),
  );
  const isFirst = $derived(!messageData.isStatus && messageData.isFirstFromUser);

  const redactedData = $derived.by(() => {
    const copy: MessageData = { ...messageData };
    if (copy.quoted?.thumbnail) {
      copy.quoted = { ...copy.quoted, thumbnail: 'REDACTED' };
    }
    if (copy.thumbnail) {
      copy.thumbnail = 'REDACTED';
    }
    return copy;
  });

  $effect(() => {
    void messageData._id;
    showDebug = false;
  });

  const toggleDebug = () => {
    showDebug = !showDebug;
  };
</script>

<li
  id={messageData.key_id}
  class="group relative flex items-center overflow-hidden px-[max(16px,8%)] {messageData.isStatus
    ? 'justify-around'
    : messageData.isSent
      ? 'justify-end'
      : 'justify-start'}"
>
  <div
    class="{isNarrow ? 'max-w-[33.33%]' : 'max-w-[66.66%]'} {isFirst
      ? 'mt-3 mb-0.5'
      : 'my-0.5'}"
  >
    <div
      class="relative flex flex-col rounded bg-white shadow-[0_1px_2px_-1.5px_#000] {isFirst
        ? 'bubble-tail'
        : ''}"
    >
      <button
        type="button"
        onclick={toggleDebug}
        aria-label="Toggle message debug info"
        class="absolute top-px right-px z-10 hidden cursor-pointer border-0 bg-[radial-gradient(circle,rgba(255,255,255,1)_35%,rgba(255,255,255,0)_70%)] p-0.5 text-[0.6em] leading-none opacity-60 [text-shadow:0_0_1px_#ffffff] group-hover:block"
      >
        ⓘ
      </button>
      {#if showDebug}
        <div class="px-2 py-1.25 font-mono text-[0.6em] leading-[1.2] break-words whitespace-pre-wrap">
          <div>{JSON.stringify(redactedData, null, 2)}</div>
        </div>
      {/if}
      {@render children?.()}
    </div>
    {@render outside?.()}
  </div>
</li>
