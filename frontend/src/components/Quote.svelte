<script>
  import Name from './Name.svelte';
  import { TYPE } from '../consts';

  export let messageData;

  let icon = '';
  let placeholder = '';
  let name = '';
  let color = '';

  const icons = {};
  icons[TYPE.IMAGE] = 'photo_camera';
  icons[TYPE.VIDEO] = 'videocam';
  icons[TYPE.AUDIO] = 'mic';
  icons[TYPE.GIF] = 'gif';

  const placeholders = {};
  placeholders[TYPE.IMAGE] = 'Photo';
  placeholders[TYPE.VIDEO] = 'Video';
  placeholders[TYPE.AUDIO] = 'Audio';
  placeholders[TYPE.GIF] = 'GIF';

  $: {
    icon = icons[messageData.quoted.message_type] || null;
    placeholder = placeholders[messageData.quoted.message_type] || null;
    name = messageData.quoted.from_me === 1 ? 'Me' : messageData.quoted.name;
    color = messageData.quoted.color;
  }
</script>


  <div class="quote" style="--border-color: {color}">
    <Name color={color}>{name}</Name>
    <div class="quote__container">
      {#if icon}
        <i class="material-icons">{icon}</i>
      {/if}
      {placeholder ?? ''}
      {messageData.quoted.text_data ?? ''}
    </div>
  </div>


<style>
  .quote {
    margin: 2px 4px;
    border-radius: 8px;
    background-color: rgba(128, 128, 128, 0.1);
    position: relative;
    overflow: hidden;
  }
  .quote:after {
    content: "";
    position: absolute;
    background-color: var(--border-color);
    width: 4px;
    top: 0;
    bottom: 0;
  }
  .quote__container {
    padding: 5px 8px;
    font-size: 0.9em;
    word-break: break-word;
    white-space: pre-line;
    line-height: 1.2;
  }
  .quote .material-icons {
    font-size: 1.1em;
    line-height: 1;
    vertical-align: bottom;
  }
</style>