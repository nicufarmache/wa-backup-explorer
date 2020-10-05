<script>
  import emojiRegex from 'emoji-regex';

  export let messageData;

  const isEmoji = (text) => {
    const regex = emojiRegex();
    const match = regex.exec(text);
    return (match && match[0] && match[0] === text)
  }


</script>

<div class="text {isEmoji(messageData.data) ? 'text--emoji': ''}">{messageData.data}</div>

<style>
  .text {
    padding: 4px 10px;
    font-size: 0.9em;
    word-break: break-word;
  }
  .text--emoji{
    font-size: 4em;
    line-height: 1;
    padding: 11px 11px 4px;
  }
</style>