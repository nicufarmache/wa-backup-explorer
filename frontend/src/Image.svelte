<script>
  export let messageData;
</script>

<div class="image">
  <a href="/files/WhatsApp/{messageData.file_path}" target="_blank">
    <img class="image__image" src="/files/WhatsApp/{messageData.file_path}" alt="{messageData.media_caption}">
  </a>
  {#if messageData.media_caption !== null}
    <div class="image__caption">{messageData.media_caption}</div>
  {/if}
</div>

<style>
  .image {
    padding: 4px 4px;
    font-size: 0.9em;
    word-break: break-word;
  }
  .image__image {
    width: 100%;
    max-height: 400px;
    display: block;
    border-radius: 4px;
    object-fit: cover;
  }
  .image__caption {
    padding: 0 6px;
    margin-top: 4px;
  }
</style>