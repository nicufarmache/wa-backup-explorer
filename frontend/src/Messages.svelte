<script>
  import TopAppBar, {Row, Section, Title} from '@smui/top-app-bar';
  import IconButton from '@smui/icon-button';
  import List, {Item, Graphic, Meta, Text, PrimaryText, SecondaryText} from '@smui/list';
  import axios from 'axios';

  import Message from './Message.svelte';

  export let selectedChat;

  let messageList = [];
  let chatName = '';

  const generateColor = (colorIndex) => (colorIndex===null) ? '#777777' : `hsl(${colorIndex * 105 % 360}, 50%, 50%)`;

  const processMessages = (list) => {
    let lastRemoteResource = null;
    return list.map(dbLine => {
      const newLine = dbLine;
      newLine.date = new Date(dbLine.timestamp).toLocaleString();
      newLine.name = dbLine.remote_resource && '+' + dbLine.remote_resource.split('@')[0];
      if (dbLine.contact) {
        newLine.name = dbLine.contact.name
      }
      newLine.memberIndex = dbLine.remote_resource && dbLine.remote_resource.split('@')[0] % 10000 || null
      newLine.color = generateColor(newLine.memberIndex);
      newLine.isSent = dbLine.key_from_me === 1;
      newLine.isFirstFromUser = (lastRemoteResource !== dbLine.remote_resource);
      lastRemoteResource = dbLine.remote_resource;
      return newLine;
    })
  }

  $: {
    if(selectedChat){
      chatName = selectedChat.name;
      axios.get(`/v1/messages/${selectedChat.remoteJid}/0/100`)
        .then(function (response) {
          messageList = processMessages(response.data.messages);
        })
        .catch(function (error) {
          console.log(error);
        })
    }
  }



</script>

<section class="messages">
  <TopAppBar variant="static" color='primary'>
    <Row>
      <Section>
        <Title>{chatName}</Title>
      </Section>
    </Row>
  </TopAppBar>
  {#if selectedChat}
    <div class="messages__list">
      <List twoLine singleSelection>
        {#each messageList as item, itemIndex}
          <Message isChat={selectedChat.isChat} messageData={item}></Message>
        {/each}
      </List>
    </div>
  {/if}

</section>

<style>
  .messages {
    width: 100%;
    height: 100vh;
    display: flex;
    flex-direction: column;
  }

  .messages__list{
    overflow: auto;
  }
</style>