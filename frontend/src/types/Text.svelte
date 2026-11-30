<script lang="ts">
  import emojiRegex from 'emoji-regex';
  import Time from '../components/Time.svelte';
  import { appState } from '../state.svelte';
  import { escapeRegExp } from '../utils/messages';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const isSingleEmoji = $derived.by(() => {
    const text = messageData.text_data;
    if (!text) return false;
    const regex = emojiRegex();
    const match = regex.exec(text);
    return Boolean(match && match[0] && match[0] === text);
  });

  type Segment = { text: string; isLink?: boolean; isMatch?: boolean };

  const segments = $derived.by((): Segment[] => {
    const raw = messageData.text_data ?? '';
    if (!raw) return [];

    // First split by URLs
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const urlParts = raw.split(urlRegex);
    const query = appState.highlightQuery.trim();
    const qRegex = query ? new RegExp(`(${escapeRegExp(query)})`, 'gi') : null;

    const out: Segment[] = [];
    for (const part of urlParts) {
      if (!part) continue;
      if (/^https?:\/\//.test(part)) {
        out.push({ text: part, isLink: true });
      } else if (qRegex) {
        const subParts = part.split(qRegex);
        for (const sub of subParts) {
          if (!sub) continue;
          out.push({ text: sub, isMatch: sub.toLowerCase() === query.toLowerCase() });
        }
      } else {
        out.push({ text: part });
      }
    }
    return out;
  });
</script>

<div
  class={isSingleEmoji
    ? 'relative px-5 pt-4 pb-4 text-[3.5em] leading-none break-words whitespace-pre-line'
    : 'px-2.5 pt-1.5 pb-1.5 text-[14px] leading-[1.35] break-words whitespace-pre-line'}
>
  {#if isSingleEmoji}
    {messageData.text_data}
  {:else}
    {#each segments as seg}
      {#if seg.isLink}
        <a
          href={seg.text}
          target="_blank"
          rel="noreferrer"
          class="text-[#027eb5] underline hover:opacity-80 dark:text-[#53bdeb]"
        >
          {seg.text}
        </a>
      {:else if seg.isMatch}
        <mark class="rounded bg-yellow-300 px-0.5 text-black">{seg.text}</mark>
      {:else}
        {seg.text}
      {/if}
    {/each}
  {/if}
  <Time {messageData} isEmoji={isSingleEmoji} />
</div>
