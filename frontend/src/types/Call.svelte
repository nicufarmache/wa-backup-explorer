<script lang="ts">
  import Time from '../components/Time.svelte';
  import { TYPE } from '../consts';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const call = $derived(messageData.call);
  const isVideo = $derived(call?.video_call ?? false);
  const isMissed = $derived(
    messageData.message_type === TYPE.MISSED_CALL ||
      (call ? !call.from_me && [2, 4, 6].includes(call.call_result ?? -1) : false),
  );
  const isDeclined = $derived(call?.call_result === 3);

  const formatDuration = (secs: number) => {
    if (!secs || secs <= 0) return '';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const title = $derived.by(() => {
    const kind = isVideo ? 'Video call' : 'Voice call';
    if (call?.is_group_call) return `Group ${kind.toLowerCase()}`;
    if (isMissed) return `Missed ${kind.toLowerCase()}`;
    return kind;
  });

  const subtitle = $derived.by(() => {
    if (call?.duration && call.duration > 0) return formatDuration(call.duration);
    if (isDeclined) return 'Declined';
    if (isMissed) return 'Tap to view call history';
    if (call?.from_me) return 'No answer';
    return 'Call';
  });
</script>

<div class="flex min-w-[210px] items-center gap-2.5 px-3 py-2 text-[13.5px]">
  <div
    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full {isMissed
      ? 'bg-red-500/15 text-red-600 dark:text-red-400'
      : 'bg-wa-accent/15 text-wa-accent dark:bg-wa-accent-dark/20 dark:text-wa-accent-dark'}"
  >
    <span class="material-icons !text-[20px]">
      {isMissed ? 'phone_missed' : isVideo ? 'videocam' : 'call'}
    </span>
  </div>
  <div class="min-w-0 flex-1">
    <div class="font-medium text-[#111b21] dark:text-[#e9edef]">{title}</div>
    <div class="text-[11.5px] text-black/55 dark:text-white/60">{subtitle}</div>
  </div>
  <Time {messageData} />
</div>
