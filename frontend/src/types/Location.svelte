<script lang="ts">
  import Time from '../components/Time.svelte';
  import { TYPE } from '../consts';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const loc = $derived(messageData.location);
  const isLive = $derived(messageData.message_type === TYPE.LIVE_LOCATION);
  const lat = $derived(loc?.live_location_final_latitude ?? loc?.latitude ?? null);
  const lng = $derived(loc?.live_location_final_longitude ?? loc?.longitude ?? null);
  const mapsUrl = $derived(
    lat !== null && lng !== null
      ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`
      : loc?.url || null,
  );
</script>

<div class="min-w-[230px] max-w-[320px] p-1.5 text-[13.5px]">
  <div class="overflow-hidden rounded-md bg-black/5 dark:bg-black/25">
    <div class="flex items-center gap-2.5 px-3 py-2.5">
      <div
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full {isLive
          ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
          : 'bg-red-500/15 text-red-600 dark:text-red-400'}"
      >
        <span class="material-icons !text-[22px]">{isLive ? 'share_location' : 'location_on'}</span>
      </div>
      <div class="min-w-0 flex-1">
        <div class="truncate font-medium text-[#111b21] dark:text-[#e9edef]">
          {loc?.place_name || (isLive ? 'Live location' : 'Shared location')}
        </div>
        {#if loc?.place_address}
          <div class="line-clamp-2 text-[11px] text-black/60 dark:text-white/60">
            {loc.place_address}
          </div>
        {:else if lat !== null && lng !== null}
          <div class="font-mono text-[11px] text-black/55 dark:text-white/55">
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </div>
        {/if}
        {#if isLive && loc?.live_location_share_duration}
          <div class="text-[10.5px] text-black/50 dark:text-white/50">
            Shared for {Math.round(loc.live_location_share_duration / 60)} min
          </div>
        {/if}
      </div>
    </div>

    {#if mapsUrl}
      <a
        href={mapsUrl}
        target="_blank"
        rel="noreferrer"
        class="flex items-center justify-center gap-1 border-t border-black/8 py-1.5 text-xs font-medium text-[#027eb5] no-underline hover:bg-black/5 dark:border-white/10 dark:text-[#53bdeb] dark:hover:bg-white/5"
      >
        <span class="material-icons !text-[15px]">map</span>
        <span>Open in Map</span>
      </a>
    {/if}
  </div>

  {#if messageData.text_data}
    <div class="mt-1 px-1 text-[13px] whitespace-pre-line">{messageData.text_data}</div>
  {/if}

  <div class="mt-1 flow-root px-1">
    <Time {messageData} />
  </div>
</div>
