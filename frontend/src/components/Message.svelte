<script>
  import Bubble from './Bubble.svelte';
  import Name from './Name.svelte';
  import Status from './Status.svelte';
  import Unknown from '../types/Unknown.svelte';
  import Deleted from '../types/Deleted.svelte';
  import Text from '../types/Text.svelte';
  import Image from '../types/Image.svelte';
  import Audio from '../types/Audio.svelte';
  import Video from '../types/Video.svelte';
  import Gif from '../types/Gif.svelte';

  export let messageData;
  export let isChat;

</script>

<Bubble messageData={messageData}>
  {#if isChat && !messageData.isSent && messageData.isFirstFromUser}
    <Name color={messageData.color}>{messageData.name}</Name>
  {/if}
  {#if messageData.isStatus}
    <Status messageData={messageData} />
  {:else if messageData.media_wa_type == 0}
    <Text messageData={messageData} />
  {:else if messageData.media_wa_type == 1}
    <Image messageData={messageData} />
  {:else if messageData.media_wa_type == 2}
    <Audio messageData={messageData} />
  {:else if messageData.media_wa_type == 3}
    <Video messageData={messageData} />
  {:else if messageData.media_wa_type == 13}
    <Gif messageData={messageData} />
  {:else if messageData.media_wa_type == 15}
    <Deleted messageData={messageData} />
  {:else}
    <Unknown messageData={messageData} />
  {/if}
</Bubble>
