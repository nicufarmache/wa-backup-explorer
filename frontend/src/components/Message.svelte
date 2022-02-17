<script>
  import Deleted from '../types/Deleted.svelte';
  import Text from '../types/Text.svelte';
  import Image from '../types/Image.svelte';
  import Audio from '../types/Audio.svelte';
  import Video from '../types/Video.svelte';
  import Gif from '../types/Gif.svelte';
  import Name from './Name.svelte';
  import Status from './Status.svelte';

  export let messageData;
  export let isChat;

  const isSupported = (message) => ['0','1','2','3','13','15'].includes(message.media_wa_type);
</script>

<li class="message {messageData.isSent ? 'message--sent' : ''} {messageData.isStatus ? 'message--status' : ''}" id="{messageData._id}">
  {#if !messageData.isStatus}
  <div class="message__bubble {messageData.isFirstFromUser ? 'message__bubble--first' : ''}">
    {#if isChat && !messageData.isSent && messageData.isFirstFromUser}
      <Name color={messageData.color}>{messageData.name}</Name>
    {/if}
    {#if messageData.media_wa_type == 0}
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
      <div class="message__unknown">Unknown type {messageData.media_wa_type}<pre>{JSON.stringify(messageData,null,2)}</pre></div>
    {/if}
  </div>
  {/if}
  {#if messageData.isStatus}
    <div class="message__bubble">
      <Status messageData={messageData} />
    </div>
  {/if}
</li>

<style>
  .message {
    display: flex;
    position: relative;
    align-items: center;
    justify-content: flex-start;
    padding: 0 max(16px, 8%);
    overflow: hidden;
  }

  .message--sent {
    justify-content: flex-end;
  }

  .message--status {
    justify-content: space-around;
  }

  .message__bubble {
    background-color: #ffffff;
    border-radius: 4px;
    max-width: 50%;
    margin: 2px 0;
    box-shadow: 0 1px 2px -1.5px #000;
    position: relative;
  }

  .message__unknown {
    padding: 4px 10px;
    font-size: 0.6em;
    word-break: break-word;
    white-space: pre-line;
    line-height: 1.2;
    opacity: 0.5;
  }
  .message__bubble--first {
    margin: 12px 0 2px;
  }

  .message__bubble--first::before {
    content: " ";
    position: absolute;
    width: 0;
    height: 0;
    height: 0;
    top: 0px;
    left: -10px;
    border-style: solid;
    border-width: 10px 10px 10px 10px;
    border-color: #ffffff transparent transparent transparent;
  }
</style>