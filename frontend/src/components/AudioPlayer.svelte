<script lang="ts">
  import { formatDuration } from '../utils/messages';

  let {
    src,
    waveform = null,
    duration = null,
    isVoiceNote = false,
  }: {
    src: string;
    waveform?: number[] | null;
    duration?: number | null;
    isVoiceNote?: boolean;
  } = $props();

  let audioEl = $state<HTMLAudioElement | null>(null);
  let playing = $state(false);
  let currentTime = $state(0);
  let totalDuration = $state(0);
  let playbackRate = $state(1);

  const effectiveDuration = $derived(totalDuration || duration || 0);
  const progress = $derived(effectiveDuration > 0 ? currentTime / effectiveDuration : 0);

  // Downsample 64-byte waveform to 36 clean bars (or fallback flat-ish bars)
  const bars = $derived.by(() => {
    const target = 36;
    if (!waveform || waveform.length === 0) {
      return Array.from({ length: target }, (_, i) => 22 + ((i * 19) % 45));
    }
    const step = waveform.length / target;
    const out: number[] = [];
    for (let i = 0; i < target; i++) {
      const idx = Math.min(waveform.length - 1, Math.floor(i * step));
      out.push(Math.max(12, Math.min(100, waveform[idx])));
    }
    return out;
  });

  const togglePlay = () => {
    if (!audioEl) return;
    if (playing) {
      audioEl.pause();
    } else {
      audioEl.playbackRate = playbackRate;
      void audioEl.play();
    }
  };

  const cycleRate = () => {
    playbackRate = playbackRate === 1 ? 1.5 : playbackRate === 1.5 ? 2 : 1;
    if (audioEl) audioEl.playbackRate = playbackRate;
  };

  const seek = (e: MouseEvent) => {
    if (!audioEl || !effectiveDuration) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audioEl.currentTime = ratio * effectiveDuration;
    currentTime = audioEl.currentTime;
  };
</script>

<audio
  bind:this={audioEl}
  {src}
  preload="metadata"
  onplay={() => (playing = true)}
  onpause={() => (playing = false)}
  onended={() => {
    playing = false;
    currentTime = 0;
  }}
  ontimeupdate={() => {
    if (audioEl) currentTime = audioEl.currentTime;
  }}
  onloadedmetadata={() => {
    if (audioEl && Number.isFinite(audioEl.duration)) totalDuration = audioEl.duration;
  }}
  class="hidden"
></audio>

<div class="flex min-w-[240px] max-w-[330px] items-center gap-2 px-1.5 py-1">
  <button
    type="button"
    onclick={togglePlay}
    aria-label={playing ? 'Pause audio' : 'Play audio'}
    class="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-wa-accent text-white shadow-sm hover:opacity-90 dark:bg-wa-accent-dark dark:text-[#111b21]"
  >
    <span class="material-icons !text-[20px]">{playing ? 'pause' : 'play_arrow'}</span>
  </button>

  <div class="flex min-w-0 flex-1 flex-col gap-1">
    <!-- Interactive Waveform -->
    <button
      type="button"
      onclick={seek}
      aria-label="Seek audio"
      class="flex h-7 w-full cursor-pointer items-center gap-[2px] border-0 bg-transparent p-0"
    >
      {#each bars as amp, idx}
        {@const filled = idx / bars.length <= progress}
        <span
          class="flex-1 rounded-full transition-colors {filled
            ? 'bg-wa-accent dark:bg-wa-accent-dark'
            : 'bg-black/25 dark:bg-white/30'}"
          style:height="{Math.max(18, amp)}%"
        ></span>
      {/each}
    </button>

    <div class="flex items-center justify-between text-[10.5px] text-black/55 dark:text-white/60">
      <span class="inline-flex items-center gap-1">
        <span class="material-icons !text-[12px]">{isVoiceNote ? 'mic' : 'audiotrack'}</span>
        <span>{formatDuration(playing || currentTime > 0 ? currentTime : effectiveDuration)}</span>
      </span>
      <button
        type="button"
        onclick={cycleRate}
        class="cursor-pointer rounded bg-black/8 px-1.5 py-0.5 text-[10px] font-semibold hover:bg-black/15 dark:bg-white/10 dark:hover:bg-white/20"
      >
        {playbackRate}x
      </button>
    </div>
  </div>
</div>
