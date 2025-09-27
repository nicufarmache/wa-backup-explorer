<script>
  export let messageData;
  let src = messageData.thumbnail && `data:image/jpeg;base64,${messageData.thumbnail}`;
</script>

<div class="thumbnail"><img class="thumbnail__img" src="{src}" alt="thumbnail"></div>

<style>
  .thumbnail {
    display: flex;
    height: 91px;
    margin: 2px 4px;
    border-radius: 8px;
    background-color: rgba(128, 128, 128, 1);
    line-height: 0;
    overflow: hidden;
  }
  .thumbnail__img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
</style>