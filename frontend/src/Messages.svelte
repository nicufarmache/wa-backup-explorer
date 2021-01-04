<script>
  import { afterUpdate } from 'svelte';
  import TopAppBar, {Row, Section, Title} from '@smui/top-app-bar';
  import List from '@smui/list';
  import SvelteInfiniteScroll from "svelte-infinite-scroll";
  import axios from 'axios';

  import Message from './Message.svelte';

  export let selectedChat;

  let messageList = [];
  let chatName = '';
  let limit;
  let limitStep = 100;
  let hasMore = false;
  let firstTime = false;
  let shouldScrollToBottom = false;
  let shouldKeepScrollPosition = false;
  let previousScrollHeight;
  let previousScrollTop;
  let containerEl;

  const generateColor = (colorIndex) => (colorIndex===null) ? '#777777' : `hsl(${colorIndex * 105 % 360}, 50%, 50%)`;

  const processMessages = (list) => {
    let lastRemoteResource = null;
    let lastDate = null;
    return list.map(dbLine => {
      const newLine = dbLine;
      newLine.date = Intl.DateTimeFormat(undefined, {dateStyle: "long"}).format(dbLine.timestamp);
      newLine.time = Intl.DateTimeFormat(undefined, {timeStyle: "short"}).format(dbLine.timestamp);
      newLine.name = dbLine.remote_resource && '+' + dbLine.remote_resource.split('@')[0];
      if (dbLine.contact) {
        newLine.name = dbLine.contact.name
      }
      newLine.memberIndex = dbLine.remote_resource && dbLine.remote_resource.split('@')[0] % 10000 || null
      newLine.color = generateColor(newLine.memberIndex);
      newLine.isStatus = (dbLine.key_from_me === 1) && (dbLine.status === 6);
      newLine.isSent = (dbLine.key_from_me === 1) && (dbLine.status !== 6);

      //calculate firts
      newLine.isFirstOnDay = (lastDate !== newLine.date);
      lastDate = newLine.date;
      if(!newLine.isStatus) {
        newLine.isFirstFromUser = (lastRemoteResource !== dbLine.remote_resource);
        lastRemoteResource = dbLine.remote_resource;
      }
      return newLine;
    })
  }

  const loadMore = () => {
    hasMore = false;

    if(firstTime) {
      limit = limitStep;
    } else {
      limit += limitStep;
    }

    chatName = selectedChat.name;
    axios.get(`/v1/messages/${selectedChat.remoteJid}/0/${limit}`)
      .then(function (response) {
        messageList = processMessages(response.data.messages.reverse());
        shouldScrollToBottom = firstTime
        shouldKeepScrollPosition = !firstTime
        previousScrollHeight = containerEl.scrollHeight;
        previousScrollTop = containerEl.scrollTop;
        firstTime = false;
        hasMore = true;
      })
      .catch(function (error) {
        console.log(error);
      })
  }

  $: {
    if(selectedChat){
      firstTime = true;
      loadMore();
    }
  }

  afterUpdate(() => {
    if (shouldScrollToBottom) {
      containerEl.scrollTo(0, containerEl.scrollHeight);
      shouldScrollToBottom = false;
    }
    if(shouldKeepScrollPosition) {
      containerEl.scrollTo(0, containerEl.scrollHeight - previousScrollHeight + previousScrollTop);
      shouldKeepScrollPosition = false
    }
  });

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
    <div class="messages__list" bind:this={containerEl}>
      <List>
        {#each messageList as item, itemIndex}
          <Message isChat={selectedChat.isChat} messageData={item}></Message>
        {/each}
      </List>
      <SvelteInfiniteScroll threshold={100} on:loadMore={loadMore} reverse={true} hasMore={hasMore} />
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