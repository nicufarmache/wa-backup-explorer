<script>
  export let color;
  const generatedColor = (color===null) ? '#777777' : `hsl(${color * 105 % 360}, 50%, 50%)`;
</script>

<div style="--name-color: {generatedColor}" class="name">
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