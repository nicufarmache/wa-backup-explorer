<script lang="ts">
  import AudioPlayer from '../components/AudioPlayer.svelte';
  import Caption from '../components/Caption.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const isVoiceNote = $derived(messageData.origin === 1);
</script>

<div class="p-1 text-[0.9em] break-words">
  {#if messageData.file_path}
    <AudioPlayer
      src="/files/WhatsApp/{messageData.file_path}"
      waveform={messageData.audio_waveform ?? null}
      duration={messageData.media_duration ?? null}
      {isVoiceNote}
    />
  {:else}
    <div class="px-2 py-1 text-xs italic opacity-60">
      {isVoiceNote ? 'Voice message unavailable' : 'Audio file unavailable'}
    </div>
  {/if}

  {#if messageData.raw_transcription_text}
    <div class="mx-1.5 mt-1 rounded bg-black/5 px-2 py-1 text-xs italic text-black/75 dark:bg-black/20 dark:text-white/75">
      “{messageData.raw_transcription_text}”
    </div>
  {/if}

  <Caption {messageData} forceText={true} />
</div>
