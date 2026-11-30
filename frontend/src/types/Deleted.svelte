<script lang="ts">
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();
</script>

<div class="px-2.5 py-1 text-[0.9em] leading-[1.2] break-words whitespace-pre-line italic opacity-50">
  This message was deleted<span
    class="float-right mt-[0.7rem] mb-[0.4rem] ml-[30px] text-[0.7rem] leading-none opacity-50"
    >{messageData.time}</span
  >
</div>
