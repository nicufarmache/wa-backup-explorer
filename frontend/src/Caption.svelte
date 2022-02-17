<script>
  import Time from './Time.svelte';

  export let messageData;
  export let noOverlay;
  export let timePrefix;

</script>

{#if noOverlay || messageData.media_caption !== null}
  <div class="caption">{messageData.media_caption ?? ''}<Time messageData={messageData} prefix={timePrefix} /></div>
{:else}
  <Time messageData={messageData} isOverlay={true} prefix={timePrefix} />
{/if}

<style>
  .caption {
    padding: 0 6px;
    margin-top: 4px;
  }
</style>