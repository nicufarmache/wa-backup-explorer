<script lang="ts">
  import { TYPE } from '../consts';
  import type { MessageData } from '../types';
  import Bubble from './Bubble.svelte';
  import Name from './Name.svelte';
  import Quote from './Quote.svelte';
  import Thumbnail from './Thumbnail.svelte';
  import Status from './Status.svelte';
  import Unknown from '../types/Unknown.svelte';
  import Deleted from '../types/Deleted.svelte';
  import Text from '../types/Text.svelte';
  import Image from '../types/Image.svelte';
  import Audio from '../types/Audio.svelte';
  import Video from '../types/Video.svelte';
  import Gif from '../types/Gif.svelte';
  import Sticker from '../types/Sticker.svelte';
  import FileMsg from '../types/File.svelte';

  let { messageData, isChat }: { messageData: MessageData; isChat: boolean } = $props();
</script>

<Bubble {messageData}>
  {#if isChat && !messageData.isSent && !messageData.isStatus && (messageData.isFirstFromUser || messageData.message_type !== TYPE.TEXT || messageData.hasQuote)}
    <Name color={messageData.color}>{messageData.name}</Name>
  {/if}
  {#if messageData.hasQuote}
    <Quote {messageData} />
  {/if}
  {#if messageData.thumbnail}
    <Thumbnail {messageData} />
  {/if}
  {#if messageData.isStatus}
    <Status {messageData} />
  {:else if messageData.message_type === TYPE.TEXT}
    <Text {messageData} />
  {:else if messageData.message_type === TYPE.IMAGE}
    <Image {messageData} />
  {:else if messageData.message_type === TYPE.AUDIO}
    <Audio {messageData} />
  {:else if messageData.message_type === TYPE.VIDEO}
    <Video {messageData} />
  {:else if messageData.message_type === TYPE.GIF}
    <Gif {messageData} />
  {:else if messageData.message_type === TYPE.FILE}
    <FileMsg {messageData} />
  {:else if messageData.message_type === TYPE.STICKER}
    <span></span>
  {:else if messageData.message_type === TYPE.DELETED}
    <Deleted {messageData} />
  {:else}
    <Unknown {messageData} />
  {/if}

  {#snippet outside()}
    {#if messageData.message_type === TYPE.STICKER}
      <Sticker {messageData} />
    {/if}
  {/snippet}
</Bubble>
