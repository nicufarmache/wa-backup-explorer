<script lang="ts">
  let { src }: { src: string } = $props();
</script>

<!-- svelte-ignore a11y_media_has_caption -->
<audio class="block w-[500px] max-w-full" controls {src}></audio>
