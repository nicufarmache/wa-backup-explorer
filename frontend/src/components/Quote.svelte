<script>
  import Name from './Name.svelte';

  export let messageData;
</script>


  <div class="quote" style="--border-color: {messageData.quoted.color}">
    <Name color={messageData.quoted.color}>{messageData.quoted.name}</Name>
    <div class="quote__container">
      {messageData.quoted.text_data ?? ''}
    </div>
  </div>


<style>
  .quote {
    padding: 2px 2px;
    margin: 2px 4px;
    border-radius: 8px;
    background-color: rgba(128, 128, 128, 0.1);
    position: relative;
    overflow: hidden;
  }
  .quote:after {
    content: "";
    position: absolute;
    background-color: var(--border-color);
    width: 4px;
    top: 0;
    bottom: 0;
  }
  .quote__container {
    padding: 5px 8px;
    font-size: 0.9em;
    word-break: break-word;
    white-space: pre-line;
    line-height: 1.2;
  }
</style>