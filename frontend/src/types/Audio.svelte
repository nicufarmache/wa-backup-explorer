<script lang="ts">
  import AudioPlayer from '../components/AudioPlayer.svelte';
  import Caption from '../components/Caption.svelte';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();
</script>

<div class="p-1 text-[0.9em] break-words">
  <AudioPlayer src="/files/WhatsApp/{messageData.file_path}" />
  <Caption {messageData} forceText={true} />
</div>
