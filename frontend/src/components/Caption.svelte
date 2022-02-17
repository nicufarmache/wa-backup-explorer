<script>
  import Time from './Time.svelte';

  export let messageData;
  export let timePrefix = null;

</script>

{#if messageData.media_caption !== null}
  <div class="caption">{messageData.media_caption}<Time messageData={messageData} prefix={timePrefix} /></div>
{:else}
  <Time messageData={messageData} isOverlay={true} prefix={timePrefix} />
{/if}

<style>
  .caption {
    padding: 0 4px;
    margin-top: 2px;
    line-height: 1.2;
  }
</style>