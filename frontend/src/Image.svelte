<script>
  export let messageData;
</script>

<div class="image">
  <a href="/files/WhatsApp/{messageData.file_path}" target="_blank">
    <img class="image__image" src="/files/WhatsApp/{messageData.file_path}" alt="{messageData.media_caption}">
  </a>
  {#if messageData.media_caption == null}
    <span class="image__time">{messageData.time}</span>
  {/if}
  {#if messageData.media_caption !== null}
    <div class="image__caption">{messageData.media_caption} <span class="image__captiontime">{messageData.time}</span></div>
  {/if}
</div>

<style>
  .image {
    padding: 4px 4px;
    font-size: 0.9em;
    word-break: break-word;
    position: relative;
  }

  .image__image {
    width: 100%;
    height: 400px;
    display: block;
    border-radius: 4px;
    object-fit: cover;
  }

  .image__caption {
    padding: 0 6px;
    margin-top: 4px;
  }

  .image__captiontime {
    font-size: 0.7rem;
    float: right;
    margin-left: 30px;
    opacity: 0.5;
    line-height: 1;
    margin-top: 0.7rem;
    margin-bottom: 0.4rem;
  }

  .image__time {
    position: absolute;
    bottom: 0;
    right: 0;
    left: 0;
    font-size: 0.7rem;
    opacity: 1;
    line-height: 1;
    margin: 4px;
    padding: 10px 4px 4px 4px;
    color: #ffffff;
    background: linear-gradient(rgba(0%,0%,0%,0), rgba(0%,0%,0%,0.2));
    text-align: right;
    border-radius: 0 0 4px 4px;
  }
</style>