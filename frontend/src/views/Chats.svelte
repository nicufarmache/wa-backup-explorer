<script lang="ts">
  import { onMount } from 'svelte';
  import type { ApiChat, ChatItem } from '../types';

  let { selectedChat = $bindable<ChatItem | null>(null) }: { selectedChat?: ChatItem | null } =
    $props();

  let chatList = $state<ChatItem[] | null>(null);

  const onSelect = (index: number) => {
    if (!chatList || !chatList[index]) return;
    selectedChat = chatList[index];
  };

  onMount(async () => {
    try {
      const response = await fetch('/v1/chats');
      const data: { chats: ApiChat[] } = await response.json();
      chatList = data.chats.map((dbLine) => {
        const isChat = dbLine.subject !== null;
        const date = new Date(dbLine.sort_timestamp);
        let name = '+' + (dbLine.user?.split('@')[0] ?? '');

        if (isChat && dbLine.subject) {
          name = dbLine.subject;
        } else if (dbLine.contact) {
          name = dbLine.contact.name;
        }

        return {
          id: dbLine._id,
          isChat,
          name,
          lastMessage: date.toLocaleString(),
          disabled: false,
        };
      });
      if (chatList.length > 0) {
        onSelect(0);
      }
    } catch (error) {
      console.error(error);
    }
  });
</script>

<section
  class="flex h-screen w-[43%] min-w-[300px] shrink-0 flex-col border-r border-black/10 bg-surface"
>
  <header class="flex h-16 shrink-0 items-center justify-between bg-primary px-3 text-white shadow-sm">
    <div class="flex min-w-0 items-center gap-2">
      <button
        type="button"
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10"
        aria-label="Menu"
      >
        <span class="material-icons">menu</span>
      </button>
      <h1 class="truncate text-xl font-medium tracking-tight">WhatsApp Backup Explorer</h1>
    </div>
    <div class="flex shrink-0 items-center">
      <button
        type="button"
        class="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10"
        aria-label="Download"
      >
        <span class="material-icons">file_download</span>
      </button>
    </div>
  </header>

  {#if chatList}
    <div class="flex-1 overflow-y-auto">
      <ul class="m-0 list-none py-2">
        {#each chatList as item, itemIndex (item.id)}
          {@const isSelected = selectedChat?.id === item.id}
          <li>
            <button
              type="button"
              onclick={() => onSelect(itemIndex)}
              disabled={item.disabled}
              class="flex w-full cursor-pointer items-center gap-4 px-4 py-2.5 text-left transition-colors hover:bg-black/5 disabled:pointer-events-none disabled:opacity-50 {isSelected
                ? 'bg-primary/12 text-primary'
                : 'text-black/87'}"
            >
              <span
                class="h-10 w-10 shrink-0"
                style="fill: hsl({(itemIndex * 97) % 360}, 60%, 70%);"
              >
                <svg width="100%" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="50" cy="50" r="50" />
                </svg>
              </span>
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="truncate text-base leading-snug font-normal">{item.name}</span>
                <span class="truncate text-sm leading-snug text-black/54">{item.lastMessage}</span>
              </span>
              <span class="material-icons shrink-0 text-black/38">info</span>
            </button>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</section>
