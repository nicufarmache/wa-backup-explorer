<script>
  import Text from './Text.svelte';
  import Name from './Name.svelte';

  export let messageData;
  export let isChat;
</script>

<li class="message {messageData.isSent ? 'message--sent' : ''}">
  <div class="message__bubble">
    {#if isChat && !messageData.isSent}
    <Name color={messageData.memberIndex}>{messageData.name}</Name>
    {/if}
    <Text>{messageData.data}</Text>
  </div>
</li>

<style>
  .message {
    display: flex;
    position: relative;
    align-items: center;
    justify-content: flex-start;
    padding: 0 max(16px, 8%);
    margin: 2px 0;
    overflow: hidden;
  }

  .message--sent {
    justify-content: flex-end;
  }

  .message__bubble {
    background-color: rgb(0, 0, 0, 0.08);
    border-radius: 4px;
    max-width: 50%;
  }
</style>