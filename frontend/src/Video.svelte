<script>
  export let messageData;
</script>

<div class="video">
  <!-- svelte-ignore a11y-media-has-caption -->
  <video class="video__video" controls width="100%">
    <source src="/files/WhatsApp/{messageData.file_path}">
  </video>
  {#if messageData.media_caption == null}
    <span class="video__time">{messageData.time}</span>
  {/if}
  {#if messageData.media_caption !== null}
    <div class="video__caption">{messageData.media_caption} <span class="video__captiontime">{messageData.time}</span></div>
  {/if}
</div>

<style>
  .video {
    padding: 4px 4px;
    font-size: 0.9em;
    word-break: break-word;
    position: relative;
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

  .video__captiontime {
    font-size: 0.7rem;
    float: right;
    margin-left: 30px;
    opacity: 0.5;
    line-height: 1;
    margin-top: 0.7rem;
    margin-bottom: 0.4rem;
  }

  .video__time {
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