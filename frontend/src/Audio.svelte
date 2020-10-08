<script>
  export let messageData;
</script>

<div class="audio">
  <!-- svelte-ignore a11y-media-has-caption -->
  <audio class="audio__audio" controls src="/files/WhatsApp/{messageData.file_path}"></audio>
  {#if messageData.media_caption !== null}
    <div class="audio__caption">{messageData.media_caption}</div>
  {/if}
</div>

<style>
  .audio {
    padding: 4px 4px;
    font-size: 0.9em;
    word-break: break-word;
  }
  .audio__audio {
    width: 500px;
    display: block;
  }
  .audio__caption {
    padding: 0 6px;
    margin-top: 4px;
  }
</style>