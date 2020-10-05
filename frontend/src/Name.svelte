<script>
  export let color;
  const generateColor = (colorIndex) => (colorIndex===null) ? '#777777' : `hsl(${colorIndex * 105 % 360}, 50%, 50%)`;
</script>

<div style="--name-color: {generateColor(color)}" class="name">
  <slot></slot>
</div>

<style>
  .name {
    padding: 3px 10px;
    font-size: 0.8em;
    line-height: 1.6;
    color: var(--name-color);
  }
</style>