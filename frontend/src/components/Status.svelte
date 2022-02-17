<script>
export let messageData;

const isStatusChange = (messageData.data !== null) && (messageData.name !== null);
</script>

{#if isStatusChange}
  <div class="status">{messageData.name} changed the status to ″{messageData.data}″</div>
{/if}

<style>
  .status {
    padding: 4px 10px;
    font-size: 0.9em;
    word-break: break-word;
  }
</style>