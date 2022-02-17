<script>
  import Chats from './Chats.svelte';
  import Messages from './Messages.svelte';

  let chat = null
</script>

<Chats bind:selectedChat={chat}/>
<Messages bind:selectedChat={chat}/>
