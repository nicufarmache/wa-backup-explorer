<script>
  import Text from './Text.svelte';
  import Name from './Name.svelte';

  export let messageData;
  export let isChat;
</script>

<li class="message {messageData.isSent ? 'message--sent' : ''} {messageData.isFirstFromUser ? 'message--first' : ''}" id="{messageData._id}">
  <div class="message__bubble">
    {#if isChat && !messageData.isSent && messageData.isFirstFromUser}
    <Name color={messageData.memberIndex}>{messageData.name}</Name>
    {/if}
    <Text messageData={messageData} />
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

  .message--first {
    margin: 12px 0 2px;
  }

  .message__bubble {
    background-color: rgb(0, 0, 0, 0.08);
    border-radius: 4px;
    max-width: 50%;
  }
</style>