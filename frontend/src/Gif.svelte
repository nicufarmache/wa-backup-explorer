<script>
  export let messageData;
</script>

<div class="gif">
  <a href="/files/WhatsApp/{messageData.file_path}" target="_blank">
    <!-- svelte-ignore a11y-media-has-caption -->
    <video class="gif__video"
      controls
      loop="true"
      width="messageData.width"
      height="messageData.height">
      <source src="/files/WhatsApp/{messageData.file_path}">
    </video>
  </a>
  {#if messageData.media_caption == null}
    <span class="gif__time">GIF {messageData.time}</span>
  {/if}
  {#if messageData.media_caption !== null}
    <div class="gif__caption">{messageData.media_caption} <span class="gif__captiontime">GIF {messageData.time}</span></div>
  {/if}
</div>

<style>
  .gif {
    padding: 4px 4px;
    font-size: 0.9em;
    word-break: break-word;
    position: relative;
  }

  .gif__video {
    max-width: 100%;
    display: block;
    border-radius: 4px;
    object-fit: cover;
  }

  .gif__caption {
    padding: 0 6px;
    margin-top: 4px;
  }

  .gif__captiontime {
    font-size: 0.7rem;
    float: right;
    margin-left: 30px;
    opacity: 0.5;
    line-height: 1;
    margin-top: 0.7rem;
    margin-bottom: 0.4rem;
  }

  .gif__time {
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