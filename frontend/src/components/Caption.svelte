<script>
  import Time from './Time.svelte';

  export let messageData;
  export let forceText = false;
  export let timePrefix = null;

</script>

{#if forceText || messageData.media_caption !== null}
  <div class="caption">{messageData.media_caption ?? ''}
  &nbsp;
  <Time messageData={messageData} prefix={timePrefix} /></div>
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