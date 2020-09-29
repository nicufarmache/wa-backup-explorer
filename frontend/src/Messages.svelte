<script>
  import TopAppBar, {Row, Section, Title} from '@smui/top-app-bar';
  import IconButton from '@smui/icon-button';
  import List, {Item, Graphic, Meta, Text, PrimaryText, SecondaryText} from '@smui/list';
  import axios from 'axios';

  export let selectedChat;

  let messageList = [];
  let chatName = '';

  $: {
    if(selectedChat){
      chatName = selectedChat.name;
      axios.get(`/v1/messages/${selectedChat.remoteJid}/0/100`)
        .then(function (response) {
          messageList = response.data.messages.map(dbLine => {
            return dbLine;
          })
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
          <Item>
            <Text>
              <PrimaryText>{item.data}</PrimaryText>
              <SecondaryText>{item.timestamp} {itemIndex}</SecondaryText>
            </Text>
          </Item>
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