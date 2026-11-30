<script lang="ts">
  import { onMount } from 'svelte';
  import Chats from './Chats.svelte';
  import Messages from './Messages.svelte';
  import { appState } from '../state.svelte';
  import type { ChatItem, Contact } from '../types';

  let chat = $state<ChatItem | null>(null);

  onMount(async () => {
    try {
      const response = await fetch('/v1/contacts');
      const data: { contacts: Contact[] } = await response.json();
      appState.contacts = data.contacts;
    } catch (error) {
      console.error(error);
    }
  });
</script>

{#if appState.contacts}
  <Chats bind:selectedChat={chat} />
  <Messages selectedChat={chat} />
{/if}
