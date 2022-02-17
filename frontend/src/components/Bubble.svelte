<script>
  export let messageData;
</script>

<div class="bubble {(!messageData.isStatus && messageData.isFirstFromUser) ? 'bubble--first' : ''}">
  <slot></slot>
</div>

<style>
.bubble {
  background-color: #ffffff;
  border-radius: 4px;
  max-width: 50%;
  margin: 2px 0;
  box-shadow: 0 1px 2px -1.5px #000;
  position: relative;
}

.bubble--first {
  margin: 12px 0 2px;
}

.bubble--first::before {
  content: " ";
  position: absolute;
  width: 0;
  height: 0;
  height: 0;
  top: 0px;
  left: -10px;
  border-style: solid;
  border-width: 10px 10px 10px 10px;
  border-color: #ffffff transparent transparent transparent;
}
</style>