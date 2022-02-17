<script>
  import AudioPlayer from '../components/AudioPlayer.svelte';
  import Time from '../components/Time.svelte';

  export let messageData;
</script>

<div class="audio">
  <AudioPlayer src="/files/WhatsApp/{messageData.file_path}" />
  <Time messageData={messageData} />
</div>

<style>
  .audio {
    padding: 4px 4px;
    font-size: 0.9em;
    word-break: break-word;
  }
</style>