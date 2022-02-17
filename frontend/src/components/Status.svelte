<script>
export let messageData;
</script>

<div class="status">{messageData.name} changed the status to "{messageData.data}""</div>

<style>
  .status {
    padding: 4px 10px;
    font-size: 0.9em;
    word-break: break-word;
  }
</style>