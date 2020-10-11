<script>
  export let messageData;
</script>

<div class="video">
  <!-- svelte-ignore a11y-media-has-caption -->
  <video class="video__video" controls width="100%">
    <source src="/files/WhatsApp/{messageData.file_path}">
  </video>
  {#if messageData.media_caption !== null}
    <div class="video__caption">{messageData.media_caption}</div>
  {/if}
</div>

<style>
  .video {
    padding: 4px 4px;
    font-size: 0.9em;
    word-break: break-word;
  }
  .video__video {
    width: auto;
    max-width: 100%;
    height: 400px;
    display: block;
    border-radius: 4px;
    background: #000;
  }
  .video__caption {
    padding: 0 6px;
    margin-top: 4px;
  }
</style>