<script>
  import AudioPlayer from './AudioPlayer.svelte';
  import Caption from './Caption.svelte';

  export let messageData;
</script>

<div class="audio">
  <AudioPlayer src="/files/WhatsApp/{messageData.file_path}" />
  <Caption messageData={messageData} noOverlay={true}/>
</div>

<style>
  .audio {
    padding: 4px 4px;
    font-size: 0.9em;
    word-break: break-word;
  }
</style>