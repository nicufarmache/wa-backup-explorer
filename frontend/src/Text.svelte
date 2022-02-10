<script>
  import emojiRegex from 'emoji-regex';

  export let messageData;

  const isEmoji = (text) => {
    const regex = emojiRegex();
    const match = regex.exec(text);
    return (match && match[0] && match[0] === text)
  }


</script>

<div class="text {isEmoji(messageData.data) ? 'text--emoji': ''}">{messageData.data} <span class="text__time">{messageData.time}</span></div>

<style>
  .text {
    padding: 4px 10px;
    font-size: 0.9em;
    word-break: break-word;
    white-space: pre-line;
    line-height: 1.2;
  }
  .text--emoji {
    font-size: 4em;
    line-height: 1;
    padding: 20px 20px 15px;
    position: relative;
  }
  .text__time {
    font-size: 0.7rem;
    float: right;
    margin-left: 30px;
    opacity: 0.5;
    line-height: 1;
    margin-top: 0.7rem;
    margin-bottom: 0.4rem;
  }

  .text--emoji .text__time {
    margin-left: 0px;
    position: absolute;
    bottom: 0;
    right: 0;
    margin-right: 0.4rem;
  }
</style>