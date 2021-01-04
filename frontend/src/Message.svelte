<script>
  import Text from './Text.svelte';
  import Name from './Name.svelte';
  import Image from './Image.svelte';
  import Audio from './Audio.svelte';
  import Video from './Video.svelte';
  import Gif from './Gif.svelte';
  import Status from './Status.svelte';

  export let messageData;
  export let isChat;
</script>

<li class="message {messageData.isSent ? 'message--sent' : ''} {messageData.isStatus ? 'message--status' : ''}" id="{messageData._id}">
  {#if ['0','1','2','3','13'].includes(messageData.media_wa_type) && !messageData.isStatus}
  <div class="message__bubble {messageData.isFirstFromUser ? 'message__bubble--first' : ''}">
    {#if isChat && !messageData.isSent && messageData.isFirstFromUser}
      <Name color={messageData.color}>{messageData.name}</Name>
    {/if}
    {#if messageData.media_wa_type == 0}
      <Text messageData={messageData} />
    {/if}
    {#if messageData.media_wa_type == 1}
      <Image messageData={messageData} />
    {/if}
    {#if messageData.media_wa_type == 2}
      <Audio messageData={messageData} />
    {/if}
    {#if messageData.media_wa_type == 3}
      <Video messageData={messageData} />
    {/if}
    {#if messageData.media_wa_type == 13}
      <Gif messageData={messageData} />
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
    background-color: rgb(0, 0, 0, 0.08);
    border-radius: 4px;
    max-width: 50%;
    margin: 2px 0;
  }

  .message__bubble--first {
    margin: 12px 0 2px;
  }
</style>